package main

import (
	"fmt"
	"os"
	"path/filepath"
	"syscall"
	"unsafe"
)

// ShellExecuteW uses the registered default browser, without invoking cmd.exe
// or a shell. Only the internally constructed loopback URL is passed to it.
func openBrowser(url string) error {
	root := os.Getenv("SystemRoot")
	if !filepath.IsAbs(root) {
		return fmt.Errorf("missing Windows system directory")
	}
	shell := syscall.NewLazyDLL(filepath.Join(root, "System32", "shell32.dll"))
	proc := shell.NewProc("ShellExecuteW")
	if err := proc.Find(); err != nil {
		return err
	}
	verb, err := syscall.UTF16PtrFromString("open")
	if err != nil {
		return err
	}
	target, err := syscall.UTF16PtrFromString(url)
	if err != nil {
		return err
	}
	result, _, _ := proc.Call(0, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(target)), 0, 0, 1)
	if result <= 32 {
		return fmt.Errorf("ShellExecuteW failed (%d)", result)
	}
	return nil
}
