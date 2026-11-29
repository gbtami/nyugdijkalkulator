package main

import (
	"io/fs"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestEmbeddedAssets(t *testing.T) {
	assets, err := fs.Sub(bundle, "dist")
	if err != nil {
		t.Fatal(err)
	}
	handler := staticHandler(assets, "127.0.0.1:12345")
	err = fs.WalkDir(assets, ".", func(name string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			return nil
		}
		req := httptest.NewRequest("GET", "/"+name, nil)
		req.Host = "127.0.0.1:12345"
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, req)
		expected, err := fs.ReadFile(assets, name)
		if err != nil {
			return err
		}
		if w.Code != 200 || w.Body.String() != string(expected) {
			t.Errorf("asset failed: %s (%d)", name, w.Code)
		}
		if w.Header().Get("Content-Security-Policy") != csp || w.Header().Get("Cache-Control") != "no-store" || w.Header().Get("X-Content-Type-Options") != "nosniff" || w.Header().Get("Referrer-Policy") != "no-referrer" {
			t.Errorf("missing security headers: %s", name)
		}
		if strings.HasSuffix(name, ".mjs") && !strings.HasPrefix(w.Header().Get("Content-Type"), "text/javascript") {
			t.Errorf("incorrect module MIME type: %s", name)
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
}

func TestRequestBoundary(t *testing.T) {
	assets, _ := fs.Sub(bundle, "dist")
	handler := staticHandler(assets, "127.0.0.1:12345")
	for _, tc := range []struct {
		method, target, host, site, body string
		status                           int
	}{
		{"GET", "/", "127.0.0.1:12345", "", "", 200},
		{"HEAD", "/", "127.0.0.1:12345", "", "", 200},
		{"GET", "/", "evil.example", "", "", 403},
		{"GET", "/", "localhost:12345", "", "", 403},
		{"GET", "http://127.0.0.1:12345/", "127.0.0.1:12345", "", "", 403},
		{"GET", "/", "127.0.0.1:12345", "cross-site", "", 403},
		{"POST", "/", "127.0.0.1:12345", "", "fake-data", 405},
		{"GET", "/?data=fake", "127.0.0.1:12345", "", "", 400},
		{"GET", "/", "127.0.0.1:12345", "", "fake-data", 400},
		{"GET", "/pdf/", "127.0.0.1:12345", "", "", 404},
		{"GET", "/pdf", "127.0.0.1:12345", "", "", 404},
		{"GET", "/../LICENSE", "127.0.0.1:12345", "", "", 404},
		{"GET", "/%2e%2e/LICENSE", "127.0.0.1:12345", "", "", 404},
		{"GET", "/package.json", "127.0.0.1:12345", "", "", 404},
		{"GET", "/missing.pdf", "127.0.0.1:12345", "", "", 404},
	} {
		t.Run(tc.method+" "+tc.target+" "+tc.host+" "+tc.site+" "+tc.body, func(t *testing.T) {
			req := httptest.NewRequest(tc.method, tc.target, strings.NewReader(tc.body))
			req.Host = tc.host
			req.Header.Set("Sec-Fetch-Site", tc.site)
			w := httptest.NewRecorder()
			handler.ServeHTTP(w, req)
			if w.Code != tc.status {
				t.Fatalf("got %d, want %d", w.Code, tc.status)
			}
			if tc.method == http.MethodHead || tc.status >= 400 {
				if w.Body.Len() != 0 {
					t.Fatal("unexpected response body")
				}
			}
			if w.Header().Get("Content-Security-Policy") != csp {
				t.Fatal("missing CSP")
			}
		})
	}
}

func TestLoopbackListener(t *testing.T) {
	first, err := listenLocal()
	if err != nil {
		t.Fatal(err)
	}
	defer first.Close()
	second, err := listenLocal()
	if err != nil {
		t.Fatal(err)
	}
	defer second.Close()
	if !strings.HasPrefix(first.Addr().String(), "127.0.0.1:") || !strings.HasPrefix(second.Addr().String(), "127.0.0.1:") || first.Addr().String() == second.Addr().String() {
		t.Fatal("listeners must be distinct IPv4 loopback addresses")
	}
}
