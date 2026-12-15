// Command uikit-bundle writes ui/dist/ui.css from the layered sources.
//
//	go run ./ui/cmd/uikit-bundle          # from the repository root
//	go run ./ui/cmd/uikit-bundle -check   # fail if dist/ui.css is out of date
package main

import (
	"bytes"
	"flag"
	"fmt"
	"os"
	"path/filepath"

	"github.com/apv022/ui-kit/ui/internal/bundle"
)

// version must match ui.Version (checked by the ui package tests).
const version = "1.0.0"

func main() {
	dir := flag.String("dir", "ui", "kit directory")
	check := flag.Bool("check", false, "only report whether dist/ui.css is current")
	flag.Parse()
	out, err := bundle.Bundle(os.DirFS(*dir), "ui.css", version)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	out = append(out, '\n')
	target := filepath.Join(*dir, "dist", "ui.css")
	if *check {
		current, _ := os.ReadFile(target)
		if !bytes.Equal(current, out) {
			fmt.Fprintln(os.Stderr, target, "is out of date: run go run ./ui/cmd/uikit-bundle")
			os.Exit(1)
		}
		fmt.Println(target, "is current")
		return
	}
	if err := os.WriteFile(target, out, 0o644); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	fmt.Printf("wrote %s (%d bytes)\n", target, len(out))
}
