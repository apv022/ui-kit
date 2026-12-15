// Package bundle joins the kit's layered CSS sources into one stylesheet.
package bundle

import (
	"bytes"
	"fmt"
	"io/fs"
	"path"
	"regexp"
)

var importRule = regexp.MustCompile(`(?m)^@import url\("([^"]+)"\);\s*$`)
var cssComment = regexp.MustCompile(`(?s)/\*.*?\*/`)
var blankLines = regexp.MustCompile(`\n{2,}`)

// Bundle inlines the @import rules of entry (normally "ui.css") from fsys and returns one stylesheet
// with comments removed. Layer order is kept because the @layer statement stays first.
func Bundle(fsys fs.FS, entry, version string) ([]byte, error) {
	src, err := fs.ReadFile(fsys, entry)
	if err != nil {
		return nil, err
	}
	var failed error
	out := importRule.ReplaceAllFunc(src, func(m []byte) []byte {
		name := path.Join(path.Dir(entry), string(importRule.FindSubmatch(m)[1]))
		part, err := fs.ReadFile(fsys, name)
		if err != nil {
			failed = fmt.Errorf("bundle %s: %w", name, err)
			return nil
		}
		if importRule.Match(part) {
			failed = fmt.Errorf("bundle %s: nested @import is not supported", name)
		}
		return append(part, '\n')
	})
	if failed != nil {
		return nil, failed
	}
	out = cssComment.ReplaceAll(out, nil)
	lines := bytes.Split(out, []byte("\n"))
	for i, l := range lines {
		lines[i] = bytes.TrimRight(l, " \t")
	}
	out = blankLines.ReplaceAll(bytes.Join(lines, []byte("\n")), []byte("\n"))
	header := fmt.Sprintf("/* UI kit %s | MIT | built from ui.css; edit the sources, not this file */\n", version)
	return append([]byte(header), bytes.TrimSpace(out)...), nil
}
