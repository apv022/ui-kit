package main

import (
	"fmt"
	"sort"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

// Task is one to-do item. Version increases on every change so stale edits can be detected.
type Task struct {
	ID      string
	Title   string
	Notes   string
	Due     string // YYYY-MM-DD or empty
	List    string
	Done    bool
	Version int
}

var Lists = []string{"Errands", "Sol", "School"}

// Store is an in-memory task store. A real app would use Sol or a database.
type Store struct {
	mu    sync.Mutex
	seq   int
	tasks map[string]*Task
}

func NewStore(today time.Time) *Store {
	day := func(n int) string { return today.AddDate(0, 0, n).Format("2006-01-02") }
	s := &Store{tasks: map[string]*Task{}}
	for _, t := range []Task{
		{Title: "Renew passport photos", Notes: "Bring the old passport.", Due: day(2), List: "Errands"},
		{Title: "Move Forgejo repos to Ritbox", Notes: "Start with ui-kit.", List: "Sol"},
		{Title: "Back up APK signing keys", Notes: "Two copies, one offline.", Due: day(1), List: "Sol"},
		{Title: "Engineering science final review", Due: day(1), List: "School"},
		{Title: "Return library books", Due: day(-1), List: "Errands", Done: true},
	} {
		s.add(t)
	}
	return s
}

func (s *Store) add(t Task) *Task {
	s.seq++
	t.ID = fmt.Sprint(s.seq)
	t.Version = 1
	s.tasks[t.ID] = &t
	return &t
}

// Query returns copies of tasks matching the filter ("open", "done", "all") and search text.
func (s *Store) Query(filter, q string) []Task {
	s.mu.Lock()
	defer s.mu.Unlock()
	q = strings.ToLower(q)
	var out []Task
	for _, t := range s.tasks {
		if (filter == "open" && t.Done) || (filter == "done" && !t.Done) {
			continue
		}
		if q != "" && !strings.Contains(strings.ToLower(t.Title+" "+t.Notes+" "+t.List), q) {
			continue
		}
		out = append(out, *t)
	}
	sort.Slice(out, func(i, j int) bool {
		a, b := out[i], out[j]
		if a.Done != b.Done {
			return !a.Done
		}
		da, db := orLast(a.Due), orLast(b.Due)
		if da != db {
			return da < db
		}
		return a.Title < b.Title
	})
	return out
}

func orLast(s string) string {
	if s == "" {
		return "9999"
	}
	return s
}

func (s *Store) Get(id string) (Task, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	t, ok := s.tasks[id]
	if !ok {
		return Task{}, false
	}
	return *t, true
}

// FieldErrors maps a form field name to a message, in the order fields appear on the form.
type FieldErrors []FieldError

type FieldError struct{ Field, ID, Message string }

func (e FieldErrors) For(field string) string {
	for _, f := range e {
		if f.Field == field {
			return f.Message
		}
	}
	return ""
}

// Validate checks input the way the server must, whatever the browser already checked.
func (s *Store) Validate(in Task, idPrefix string) FieldErrors {
	s.mu.Lock()
	defer s.mu.Unlock()
	var errs FieldErrors
	title := strings.TrimSpace(in.Title)
	switch {
	case title == "":
		errs = append(errs, FieldError{"title", idPrefix + "title", "Enter a task title"})
	case utf8.RuneCountInString(title) > 120:
		errs = append(errs, FieldError{"title", idPrefix + "title", "Task title must be 120 characters or fewer"})
	default:
		for _, t := range s.tasks {
			if t.ID != in.ID && t.List == in.List && strings.EqualFold(t.Title, title) {
				errs = append(errs, FieldError{"title", idPrefix + "title", fmt.Sprintf("A task called %q is already in %s", title, in.List)})
				break
			}
		}
	}
	if in.Due != "" {
		if _, err := time.Parse("2006-01-02", in.Due); err != nil {
			errs = append(errs, FieldError{"due", idPrefix + "due", "Enter a real date"})
		}
	}
	known := false
	for _, l := range Lists {
		known = known || l == in.List
	}
	if !known {
		errs = append(errs, FieldError{"list", idPrefix + "list", "Select a list"})
	}
	return errs
}

func (s *Store) Create(in Task) Task {
	s.mu.Lock()
	defer s.mu.Unlock()
	in.Title = strings.TrimSpace(in.Title)
	return *s.add(in)
}

// ErrConflict means the task changed since the form was loaded.
type ErrConflict struct{ Current Task }

func (e ErrConflict) Error() string { return "task changed since it was loaded" }

func (s *Store) Update(in Task, version int, force bool) (Task, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	t, ok := s.tasks[in.ID]
	if !ok {
		return Task{}, fmt.Errorf("not found")
	}
	if !force && t.Version != version {
		return Task{}, ErrConflict{*t}
	}
	t.Title, t.Notes, t.Due, t.List, t.Done = strings.TrimSpace(in.Title), in.Notes, in.Due, in.List, in.Done
	t.Version++
	return *t, nil
}

func (s *Store) Delete(id string) (Task, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	t, ok := s.tasks[id]
	if ok {
		delete(s.tasks, id)
	}
	if !ok {
		return Task{}, false
	}
	return *t, true
}
