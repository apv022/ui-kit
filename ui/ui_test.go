package ui

import (
	"bytes"
	"io/fs"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/apv022/ui-kit/ui/internal/bundle"
)

func TestDistIsCurrent(t *testing.T) {
	want, err := bundle.Bundle(os.DirFS("."), "ui.css", Version)
	if err != nil {
		t.Fatal(err)
	}
	got, err := fs.ReadFile(FS(), "dist/ui.css")
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(bytes.TrimSpace(got), bytes.TrimSpace(want)) {
		t.Fatal("dist/ui.css is out of date or the version differs: run go run ./ui/cmd/uikit-bundle")
	}
	if bytes.Contains(got, []byte("@import")) {
		t.Fatal("bundle still contains @import")
	}
}

func TestHandler(t *testing.T) {
	h := Handler()
	cases := []struct {
		path, method string
		status       int
		ctype        string
	}{
		{"/dist/ui.css", "GET", 200, "text/css"},
		{"/js/menu.js", "GET", 200, "text/javascript"},
		{"/icons/sprite.svg", "GET", 200, "image/svg+xml"},
		{"/js/", "GET", 404, ""},
		{"/../go.mod", "GET", 404, ""},
		{"/missing.css", "GET", 404, ""},
		{"/dist/ui.css", "POST", 405, ""},
	}
	for _, c := range cases {
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest(c.method, c.path, nil))
		if rec.Code != c.status {
			t.Errorf("%s %s: status %d, want %d", c.method, c.path, rec.Code, c.status)
		}
		if c.ctype != "" && !strings.HasPrefix(rec.Header().Get("Content-Type"), c.ctype) {
			t.Errorf("%s: content type %q", c.path, rec.Header().Get("Content-Type"))
		}
		if c.status == 200 && rec.Header().Get("X-Content-Type-Options") != "nosniff" {
			t.Errorf("%s: missing nosniff", c.path)
		}
	}
}
