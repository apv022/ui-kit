package main

import (
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"net/url"
	"regexp"
	"strings"
	"testing"
	"time"
)

func setup(t *testing.T) (*httptest.Server, *http.Client) {
	t.Helper()
	ts := httptest.NewServer(NewServer(NewStore(time.Date(2026, 12, 15, 0, 0, 0, 0, time.UTC))))
	t.Cleanup(ts.Close)
	jar, _ := cookiejar.New(nil)
	client := &http.Client{Jar: jar, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	return ts, client
}

func get(t *testing.T, c *http.Client, u string) (*http.Response, string) {
	t.Helper()
	res, err := c.Get(u)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var b strings.Builder
	buf := make([]byte, 4096)
	for {
		n, err := res.Body.Read(buf)
		b.Write(buf[:n])
		if err != nil {
			break
		}
	}
	return res, b.String()
}

var csrfField = regexp.MustCompile(`name="csrf" value="([^"]+)"`)

func token(t *testing.T, body string) string {
	t.Helper()
	m := csrfField.FindStringSubmatch(body)
	if m == nil {
		t.Fatal("no csrf field in page")
	}
	return m[1]
}

func post(t *testing.T, c *http.Client, u string, form url.Values) (*http.Response, string) {
	t.Helper()
	res, err := c.PostForm(u, form)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var b strings.Builder
	buf := make([]byte, 4096)
	for {
		n, err := res.Body.Read(buf)
		b.Write(buf[:n])
		if err != nil {
			break
		}
	}
	return res, b.String()
}

func TestListHeadersAndAssets(t *testing.T) {
	ts, c := setup(t)
	res, body := get(t, c, ts.URL+"/")
	if res.StatusCode != 200 {
		t.Fatalf("status %d", res.StatusCode)
	}
	for _, h := range []string{"Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options"} {
		if res.Header.Get(h) == "" {
			t.Errorf("missing %s", h)
		}
	}
	if !strings.Contains(body, "Renew passport photos") || strings.Contains(body, "Return library books") {
		t.Error("open filter should list open tasks only")
	}
	res, css := get(t, c, ts.URL+"/ui/dist/ui.css")
	if res.StatusCode != 200 || !strings.HasPrefix(res.Header.Get("Content-Type"), "text/css") || !strings.Contains(css, "@layer ui.reset") {
		t.Errorf("css asset: %d %s", res.StatusCode, res.Header.Get("Content-Type"))
	}
	res, _ = get(t, c, ts.URL+"/ui/js/auto.js")
	if !strings.HasPrefix(res.Header.Get("Content-Type"), "text/javascript") {
		t.Errorf("js content type %q", res.Header.Get("Content-Type"))
	}
}

func TestSearchFilterAndNotFound(t *testing.T) {
	ts, c := setup(t)
	_, body := get(t, c, ts.URL+"/?filter=done")
	if !strings.Contains(body, "Return library books") {
		t.Error("done filter")
	}
	_, body = get(t, c, ts.URL+"/?q=%3Cscript%3E")
	if strings.Contains(body, "<script>") || !strings.Contains(body, "No tasks match") {
		t.Error("search text must be escaped and show the empty state")
	}
	res, body := get(t, c, ts.URL+"/?task=999")
	if res.StatusCode != 404 || !strings.Contains(body, "This task isn't here") {
		t.Errorf("not found: %d", res.StatusCode)
	}
}

func TestPostWithoutCSRFIsRefused(t *testing.T) {
	ts, c := setup(t)
	res, _ := post(t, c, ts.URL+"/tasks", url.Values{"title": {"x"}, "list": {"Errands"}})
	if res.StatusCode != http.StatusForbidden {
		t.Fatalf("status %d", res.StatusCode)
	}
}

func TestCreateValidationAndSuccess(t *testing.T) {
	ts, c := setup(t)
	_, page := get(t, c, ts.URL+"/tasks/new")
	tok := token(t, page)
	res, body := post(t, c, ts.URL+"/tasks", url.Values{"csrf": {tok}, "title": {"  "}, "list": {"Errands"}, "due": {"2026-13-40"}})
	if res.StatusCode != http.StatusUnprocessableEntity {
		t.Fatalf("status %d", res.StatusCode)
	}
	for _, want := range []string{"<title>Error: New task", "There is a problem", `href="#new-title"`, "Enter a task title", `href="#new-due"`, "Enter a real date", `aria-invalid="true"`, `id="new-title-error"`} {
		if !strings.Contains(body, want) {
			t.Errorf("missing %q", want)
		}
	}
	if !strings.Contains(body, `value="2026-13-40"`) {
		t.Error("input must be kept after an error")
	}
	res, _ = post(t, c, ts.URL+"/tasks", url.Values{"csrf": {tok}, "title": {`Buy <b>paper</b>`}, "list": {"Errands"}})
	if res.StatusCode != http.StatusSeeOther || !strings.Contains(res.Header.Get("Location"), "msg=created") {
		t.Fatalf("create: %d %s", res.StatusCode, res.Header.Get("Location"))
	}
	_, body = get(t, c, ts.URL+res.Header.Get("Location"))
	if strings.Contains(body, "<b>paper</b>") || !strings.Contains(body, "Buy &lt;b&gt;paper&lt;/b&gt;") || !strings.Contains(body, "Task added") {
		t.Error("created title must be escaped and a confirmation shown")
	}
}

func TestUpdateConflictAndDuplicate(t *testing.T) {
	ts, c := setup(t)
	_, page := get(t, c, ts.URL+"/?task=1")
	tok := token(t, page)
	form := url.Values{"csrf": {tok}, "version": {"1"}, "title": {"Renew passport photos (booked)"}, "list": {"Errands"}}
	res, _ := post(t, c, ts.URL+"/tasks/1", form)
	if res.StatusCode != http.StatusSeeOther {
		t.Fatalf("update: %d", res.StatusCode)
	}
	form.Set("title", "Mine again")
	res, body := post(t, c, ts.URL+"/tasks/1", form) // stale version 1
	if res.StatusCode != http.StatusConflict || !strings.Contains(body, "changed on another device") || !strings.Contains(body, `value="Mine again"`) {
		t.Fatalf("conflict: %d", res.StatusCode)
	}
	form.Set("resolve", "mine")
	if res, _ = post(t, c, ts.URL+"/tasks/1", form); res.StatusCode != http.StatusSeeOther {
		t.Fatalf("keep mine: %d", res.StatusCode)
	}
	res, body = post(t, c, ts.URL+"/tasks/2", url.Values{"csrf": {tok}, "version": {"1"}, "title": {"back up apk signing keys"}, "list": {"Sol"}})
	if res.StatusCode != http.StatusUnprocessableEntity || !strings.Contains(body, "is already in Sol") {
		t.Fatalf("duplicate: %d", res.StatusCode)
	}
}

func TestDelete(t *testing.T) {
	ts, c := setup(t)
	_, page := get(t, c, ts.URL+"/tasks/3/delete")
	if !strings.Contains(page, "Delete \"Back up APK signing keys\"?") {
		t.Fatal("confirmation page")
	}
	res, _ := post(t, c, ts.URL+"/tasks/3/delete", url.Values{"csrf": {token(t, page)}})
	if res.StatusCode != http.StatusSeeOther {
		t.Fatalf("delete: %d", res.StatusCode)
	}
	if res, _ := get(t, c, ts.URL+"/?task=3"); res.StatusCode != 404 {
		t.Error("deleted task should be gone")
	}
}
