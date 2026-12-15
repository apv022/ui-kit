// Command example serves a server-rendered Tasks flow built with the UI kit and Go's html/template.
// It binds to loopback by default; put it behind Sol or a reverse proxy with TLS to share it.
//
//	go run ./ui/adapters/go/example        # then open http://127.0.0.1:8090/
package main

import (
	"flag"
	"log"
	"net/http"
	"time"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8090", "listen address")
	flag.Parse()
	srv := &http.Server{
		Addr:              *addr,
		Handler:           NewServer(NewStore(time.Now())),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      30 * time.Second,
	}
	log.Printf("tasks example at http://%s/", *addr)
	log.Fatal(srv.ListenAndServe())
}
