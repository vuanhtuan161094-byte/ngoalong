//go:build !windows

package main

import ("fmt";"os";"os/exec")
func openBrowser(url string) error{return exec.Command("xdg-open",url).Start()}
func showError(s string){fmt.Fprintln(os.Stderr,s)}
