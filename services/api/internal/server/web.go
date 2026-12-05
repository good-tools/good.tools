package server

import (
	"encoding/json"
	"io"
	"net/http"
	"path"
	"strings"
)

// configJS serves the web app's runtime config, generated once from the environment.
func (s *Server) configJS() http.Handler {
	c := s.Config
	b, _ := json.MarshalIndent(map[string]any{
		"ENABLE_TELEMETRY":     c.EnableTelemetry,
		"GA_TRACKING_ID":       c.GATrackingID,
		"DISABLE_ONLINE_TOOLS": c.DisableOnlineTools,
		"API_URL":              c.APIURL,
	}, "", "  ")
	body := []byte("window.__RUNTIME_CONFIG__ = " + string(b) + ";\n")
	return http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		_, _ = w.Write(body)
	})
}

// static serves STATIC_DIR. /<page> is served from <page>.html when it exists (the web
// build writes one per tool); other unknown paths get 404.html with a 404 status, or
// index.html (SPA fallback) when the build has no 404.html. Never under /assets (a missing
// hashed asset must 404, not return HTML) or /api.
func (s *Server) static() http.Handler {
	root := http.Dir(s.Config.StaticDir)
	files := http.FileServer(root)
	isFile := func(name string) bool {
		f, err := root.Open(name)
		if err != nil {
			return false
		}
		defer func() { _ = f.Close() }()
		fi, err := f.Stat()
		return err == nil && !fi.IsDir()
	}
	// serve writes an HTML page with the given status (http.FileServer would redirect /index.html)
	serve := func(w http.ResponseWriter, r *http.Request, name string, status int) {
		f, err := root.Open(name)
		if err != nil {
			http.NotFound(w, r)
			return
		}
		defer func() { _ = f.Close() }()
		w.Header().Set("Cache-Control", "no-cache")
		if status != http.StatusOK {
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.WriteHeader(status)
			_, _ = io.Copy(w, f)
			return
		}
		fi, err := f.Stat()
		if err != nil {
			http.NotFound(w, r)
			return
		}
		http.ServeContent(w, r, name, fi.ModTime(), f)
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p := path.Clean("/" + r.URL.Path)
		if p == "/api" || strings.HasPrefix(p, "/api/") {
			writeError(w, http.StatusNotFound, "not found")
			return
		}
		assets := strings.HasPrefix(p, "/assets/")
		switch {
		case p == "/" || p == "/index.html":
			serve(w, r, "/index.html", http.StatusOK)
		case isFile(p):
			if assets {
				w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
			} else {
				w.Header().Set("Cache-Control", "no-cache")
			}
			files.ServeHTTP(w, r)
		case assets:
			http.NotFound(w, r)
		case path.Ext(p) == "" && isFile(p+".html"):
			serve(w, r, p+".html", http.StatusOK)
		case isFile("/404.html"):
			serve(w, r, "/404.html", http.StatusNotFound)
		default:
			serve(w, r, "/index.html", http.StatusOK)
		}
	})
}
