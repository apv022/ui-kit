// Package ui embeds the UI kit's static assets (CSS, JavaScript modules, icons) so a Go server can
// serve them from its own origin with no CDN and no build step at runtime.
//
//	mux.Handle("/ui/", http.StripPrefix("/ui/", ui.Handler()))
//
// Pages then link /ui/dist/ui.css, set <html class="ui" data-ui-icons="/ui/icons/sprite.svg">
// and, optionally, load /ui/js/auto.js as a module.
package ui

import (
	"embed"
	"io/fs"
	"mime"
	"net/http"
	"path"
	"strings"
)

//go:embed ui.css tokens css js icons dist
var assets embed.FS

// Version is the kit version these assets belong to.
const Version = "1.0.0"

// FS returns the embedded assets rooted at the kit directory (ui.css, dist/, css/, tokens/, js/, icons/).
func FS() fs.FS { return assets }

// Handler serves the embedded assets. Directory listings are refused, every response carries
// nosniff, and files are marked cacheable for a day (append ?v=ui.Version to bust caches).
func Handler() http.Handler {
	files := http.FileServer(http.FS(assets))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			w.Header().Set("Allow", "GET, HEAD")
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		name := strings.TrimPrefix(path.Clean("/"+r.URL.Path), "/")
		info, err := fs.Stat(assets, name)
		if name == "" || err != nil || info.IsDir() {
			http.NotFound(w, r)
			return
		}
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Cache-Control", "public, max-age=86400")
		if t := contentType(name); t != "" {
			h.Set("Content-Type", t)
		}
		files.ServeHTTP(w, r)
	})
}

func contentType(name string) string {
	switch path.Ext(name) {
	case ".js":
		return "text/javascript; charset=utf-8"
	case ".css":
		return "text/css; charset=utf-8"
	case ".svg":
		return "image/svg+xml"
	}
	return mime.TypeByExtension(path.Ext(name))
}
