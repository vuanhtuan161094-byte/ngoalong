//go:build windows

package main

import (
 "fmt"
 "os"
 "syscall"
 "unsafe"
)

var shell = syscall.NewLazyDLL("shell32.dll")
var user = syscall.NewLazyDLL("user32.dll")
func wide(s string)*uint16 { p,_:=syscall.UTF16PtrFromString(s);return p }
func openBrowser(url string) error {
 r,_,_:=shell.NewProc("ShellExecuteW").Call(0,uintptr(unsafe.Pointer(wide("open"))),uintptr(unsafe.Pointer(wide(url))),0,0,1)
 if r<=32{return fmt.Errorf("Cannot open default browser (ShellExecute code %d).",r)}
 return nil
}
func showError(s string){
 fmt.Fprintln(os.Stderr,s)
 user.NewProc("MessageBoxW").Call(0,uintptr(unsafe.Pointer(wide(s))),uintptr(unsafe.Pointer(wide("Ngoa Long"))),0x10)
}
