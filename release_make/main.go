// The launcher serves only compiled, embedded assets. PDF processing remains
// entirely inside the browser; this executable never reads the selected PDF.
package main

import (
	"bytes"
	"embed"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path"
	"strings"
	"time"
)

//go:embed dist
var bundle embed.FS

const csp = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

func staticHandler(assets fs.FS, host string) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Also cover workers, errors and non-HTML responses with the response CSP.
		w.Header().Set("Content-Security-Policy", csp)
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Cache-Control", "no-store")
		// Reject foreign Host values (including DNS rebinding), absolute-form
		// requests, cross-site browser loads and all requests with a query string.
		if r.Host != host || r.URL.IsAbs() || r.URL.Host != "" || r.Header.Get("Sec-Fetch-Site") == "cross-site" {
			w.WriteHeader(http.StatusForbidden)
			return
		}
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			w.Header().Set("Allow", "GET, HEAD")
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		if r.URL.RawQuery != "" || r.URL.ForceQuery || r.ContentLength != 0 || len(r.TransferEncoding) != 0 {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		name := strings.TrimPrefix(r.URL.Path, "/")
		if r.URL.Path == "/" {
			name = "index.html"
		}
		if name == "." || !fs.ValidPath(name) || strings.Contains(name, "\\") || r.URL.RawPath != "" {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		// An explicit file read, not FileServer: no directory listing, redirect,
		// filesystem fallback, upload route, or request-derived file on disk.
		data, err := fs.ReadFile(assets, name)
		if err != nil {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		switch path.Ext(name) {
		case ".html":
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
		case ".css":
			w.Header().Set("Content-Type", "text/css; charset=utf-8")
		case ".js", ".mjs":
			w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
		default:
			w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		}
		http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(data))
	})
}

func listenLocal() (net.Listener, error) {
	return net.Listen("tcp4", "127.0.0.1:0")
}

func run(noBrowser bool) error {
	assets, err := fs.Sub(bundle, "dist")
	if err != nil {
		return err
	}
	listener, err := listenLocal()
	if err != nil {
		return err
	}
	defer listener.Close()
	host := listener.Addr().String()
	url := "http://" + host + "/"
	server := &http.Server{
		Handler:           staticHandler(assets, host),
		ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second,
		WriteTimeout: 30 * time.Second, IdleTimeout: 30 * time.Second,
		MaxHeaderBytes: 16 << 10,
		ErrorLog:       log.New(io.Discard, "", 0),
	}
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt)
	defer signal.Stop(stop)
	done := make(chan error, 1)
	go func() { done <- server.Serve(listener) }()
	fmt.Println("Nyugdíjkalkulátor – helyi fejlesztői tesztverzió")
	fmt.Println("A számítás a saját számítógépén történik. Internetkapcsolat nem szükséges.")
	fmt.Println("Nyissa meg a böngészőben: " + url)
	fmt.Println("A program leállításához zárja be ezt az ablakot, vagy nyomjon Ctrl+C-t.")
	if !noBrowser {
		go func() {
			if err := openBrowser(url); err != nil {
				fmt.Fprintln(os.Stderr, "A böngésző nem indult el automatikusan. Nyissa meg a fenti címet kézzel.")
			}
		}()
	}
	select {
	case <-stop:
		return server.Close()
	case err := <-done:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err
	}
}

func main() {
	noBrowser := flag.Bool("no-browser", false, "Ne nyissa meg automatikusan a böngészőt")
	flag.Parse()
	if err := run(*noBrowser); err != nil {
		fmt.Fprintln(os.Stderr, "A helyi program nem indítható el:", err)
		fmt.Fprintln(os.Stderr, "A kilépéshez nyomjon Entert.")
		fmt.Scanln()
		os.Exit(1)
	}
}
