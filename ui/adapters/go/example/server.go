package main

import (
	"crypto/rand"
	"crypto/subtle"
	"embed"
	"encoding/base64"
	"html/template"
	"log"
	"net/http"
	"net/url"
	"strconv"
	"time"

	"github.com/apv022/ui-kit/ui"
)

//go:embed templates/*.html
var templateFS embed.FS

var pages = template.Must(template.New("").Funcs(template.FuncMap{
	"dict": func(kv ...any) map[string]any {
		m := map[string]any{}
		for i := 0; i+1 < len(kv); i += 2 {
			m[kv[i].(string)] = kv[i+1]
		}
		return m
	},
	"due": func(s string) string {
		if s == "" {
			return ""
		}
		t, err := time.Parse("2006-01-02", s)
		if err != nil {
			return s
		}
		return "Due " + t.Format("Mon 2 Jan")
	},
}).ParseFS(templateFS, "templates/*.html"))

// Server renders the Tasks flow on the server. It works with JavaScript off; with it on, the kit's
// modules add the error summary before submit, menus, dialogs and the pending state.
type Server struct {
	store *Store
	mux   *http.ServeMux
}

func NewServer(store *Store) *Server {
	s := &Server{store: store, mux: http.NewServeMux()}
	s.mux.Handle("GET /ui/", http.StripPrefix("/ui/", ui.Handler()))
	s.mux.HandleFunc("GET /{$}", s.list)
	s.mux.HandleFunc("GET /tasks/new", s.newForm)
	s.mux.HandleFunc("POST /tasks", s.create)
	s.mux.HandleFunc("POST /tasks/{id}", s.update)
	s.mux.HandleFunc("GET /tasks/{id}/delete", s.confirmDelete)
	s.mux.HandleFunc("POST /tasks/{id}/delete", s.remove)
	return s
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	h := w.Header()
	h.Set("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
	h.Set("X-Content-Type-Options", "nosniff")
	h.Set("Referrer-Policy", "no-referrer")
	h.Set("X-Frame-Options", "DENY")
	if r.Method == http.MethodPost {
		r.Body = http.MaxBytesReader(w, r.Body, 64<<10)
		if !s.validCSRF(r) {
			http.Error(w, "This form expired. Go back, reload the page and try again.", http.StatusForbidden)
			return
		}
	}
	s.mux.ServeHTTP(w, r)
}

// ---- CSRF: double-submit cookie (SameSite=Strict) compared in constant time ----

const csrfCookie = "uikit_csrf"

func (s *Server) csrfToken(w http.ResponseWriter, r *http.Request) string {
	if c, err := r.Cookie(csrfCookie); err == nil && len(c.Value) >= 32 {
		return c.Value
	}
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	token := base64.RawURLEncoding.EncodeToString(b)
	http.SetCookie(w, &http.Cookie{Name: csrfCookie, Value: token, Path: "/", HttpOnly: true, SameSite: http.SameSiteStrictMode, Secure: r.TLS != nil})
	return token
}

func (s *Server) validCSRF(r *http.Request) bool {
	c, err := r.Cookie(csrfCookie)
	if err != nil || c.Value == "" {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(c.Value), []byte(r.PostFormValue("csrf"))) == 1
}

// ---- view model ----

type view struct {
	Title    string
	CSRF     string
	Filter   string
	Q        string
	Tasks    []Task
	Current  *Task
	Missing  bool
	Form     Task
	Version  int
	Errors   FieldErrors
	Conflict *Task
	Flash    string
	Lists    []string
	NewTask  bool
	Delete   *Task
	Filters  []filterLink
	BackHref string
}

type filterLink struct {
	Label, Href string
	Current     bool
}

func (s *Server) base(w http.ResponseWriter, r *http.Request) *view {
	q := r.URL.Query()
	filter := q.Get("filter")
	if filter != "done" && filter != "all" {
		filter = "open"
	}
	v := &view{Title: "Tasks", CSRF: s.csrfToken(w, r), Filter: filter, Q: q.Get("q"), Lists: Lists}
	v.Tasks = s.store.Query(filter, v.Q)
	for _, f := range []struct{ key, label string }{{"open", "Open"}, {"done", "Done"}, {"all", "All"}} {
		v.Filters = append(v.Filters, filterLink{f.label, listURL(f.key, v.Q, ""), f.key == filter})
	}
	v.BackHref = listURL(filter, v.Q, "")
	switch q.Get("msg") {
	case "saved":
		v.Flash = "Changes saved"
	case "created":
		v.Flash = "Task added"
	case "deleted":
		v.Flash = "Task deleted"
	}
	return v
}

func listURL(filter, q, task string) string {
	p := url.Values{}
	if filter != "" && filter != "open" {
		p.Set("filter", filter)
	}
	if q != "" {
		p.Set("q", q)
	}
	if task != "" {
		p.Set("task", task)
	}
	if len(p) == 0 {
		return "/"
	}
	return "/?" + p.Encode()
}

func (s *Server) render(w http.ResponseWriter, status int, v *view) {
	if len(v.Errors) > 0 {
		v.Title = "Error: " + v.Title
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.WriteHeader(status)
	if err := pages.ExecuteTemplate(w, "page", v); err != nil {
		log.Printf("render: %v", err)
	}
}

// ---- handlers ----

func (s *Server) list(w http.ResponseWriter, r *http.Request) {
	v := s.base(w, r)
	if id := r.URL.Query().Get("task"); id != "" {
		t, ok := s.store.Get(id)
		if !ok {
			v.Missing = true
			v.Title = "Task not found · Tasks"
			s.render(w, http.StatusNotFound, v)
			return
		}
		v.Current, v.Form, v.Version = &t, t, t.Version
		v.Title = t.Title + " · Tasks"
	}
	s.render(w, http.StatusOK, v)
}

func (s *Server) newForm(w http.ResponseWriter, r *http.Request) {
	v := s.base(w, r)
	v.NewTask, v.Title = true, "New task · Tasks"
	v.Form = Task{List: Lists[0]}
	s.render(w, http.StatusOK, v)
}

func formTask(r *http.Request) Task {
	return Task{Title: r.PostFormValue("title"), Notes: r.PostFormValue("notes"), Due: r.PostFormValue("due"), List: r.PostFormValue("list"), Done: r.PostFormValue("done") == "on"}
}

func (s *Server) create(w http.ResponseWriter, r *http.Request) {
	in := formTask(r)
	if errs := s.store.Validate(in, "new-"); len(errs) > 0 {
		v := s.base(w, r)
		v.NewTask, v.Title, v.Form, v.Errors = true, "New task · Tasks", in, errs
		s.render(w, http.StatusUnprocessableEntity, v)
		return
	}
	t := s.store.Create(in)
	http.Redirect(w, r, listURL("", "", t.ID)+"&msg=created", http.StatusSeeOther)
}

func (s *Server) update(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	current, ok := s.store.Get(id)
	if !ok {
		http.Error(w, "That task no longer exists.", http.StatusNotFound)
		return
	}
	in := formTask(r)
	in.ID = id
	version, _ := strconv.Atoi(r.PostFormValue("version"))
	v := s.base(w, r)
	v.Current, v.Form, v.Version, v.Title = &current, in, version, current.Title+" · Tasks"
	if errs := s.store.Validate(in, "edit-"); len(errs) > 0 {
		v.Errors = errs
		s.render(w, http.StatusUnprocessableEntity, v)
		return
	}
	saved, err := s.store.Update(in, version, r.PostFormValue("resolve") == "mine")
	if c, isConflict := err.(ErrConflict); isConflict {
		v.Conflict = &c.Current
		v.Version = c.Current.Version
		s.render(w, http.StatusConflict, v)
		return
	}
	if err != nil {
		http.Error(w, "Couldn't save the task.", http.StatusInternalServerError)
		return
	}
	http.Redirect(w, r, listURL(r.URL.Query().Get("filter"), r.URL.Query().Get("q"), saved.ID)+"&msg=saved", http.StatusSeeOther)
}

func (s *Server) confirmDelete(w http.ResponseWriter, r *http.Request) {
	t, ok := s.store.Get(r.PathValue("id"))
	v := s.base(w, r)
	if !ok {
		v.Missing = true
		s.render(w, http.StatusNotFound, v)
		return
	}
	v.Delete, v.Title = &t, "Delete "+t.Title+"? · Tasks"
	s.render(w, http.StatusOK, v)
}

func (s *Server) remove(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.store.Delete(r.PathValue("id")); !ok {
		http.Error(w, "That task no longer exists.", http.StatusNotFound)
		return
	}
	target := listURL("", "", "")
	if target == "/" {
		target = "/?msg=deleted"
	} else {
		target += "&msg=deleted"
	}
	http.Redirect(w, r, target, http.StatusSeeOther)
}
