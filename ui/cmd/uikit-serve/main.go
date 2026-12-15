// Command uikit-serve serves the repository over HTTP on the loopback interface, so the gallery and
// the example flow can load their ES modules and icon sprite (browsers block both on file://).
//
//	go run ./ui/cmd/uikit-serve           # then open http://127.0.0.1:8080/ui/examples/
package main

import (
	"flag"
	"log"
	"net/http"
	"strings"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8080", "listen address (keep it on loopback)")
	root := flag.String("root", ".", "directory to serve")
	flag.Parse()
	files := http.FileServer(http.Dir(*root))
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Cache-Control", "no-store")
		h.Set("Referrer-Policy", "no-referrer")
		if strings.HasSuffix(r.URL.Path, ".js") {
			h.Set("Content-Type", "text/javascript; charset=utf-8")
		}
		files.ServeHTTP(w, r)
	})
	log.Printf("serving %s at http://%s/ui/examples/", *root, *addr)
	log.Fatal(http.ListenAndServe(*addr, handler))
}
