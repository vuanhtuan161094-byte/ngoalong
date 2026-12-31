package main

import (
 "crypto/sha256"
 "encoding/hex"
 "flag"
 "fmt"
 "io"
 "io/fs"
 "net"
 "net/http"
 "os"
 "path/filepath"
 "strings"
 "time"
)

const address = "127.0.0.1:18765"
const origin = "http://" + address
const health = "/__ngoalong/health"

func digest(p string) (string,error) {
 f,e:=os.Open(p); if e!=nil{return "",e}; defer f.Close()
 h:=sha256.New(); if _,e=io.Copy(h,f);e!=nil{return "",e};return hex.EncodeToString(h.Sum(nil)),nil
}
func ready(id string) bool {
 c:=http.Client{Timeout:2*time.Second}
 r,e:=c.Get(origin+health);if e!=nil{return false};defer r.Body.Close()
 b,e:=io.ReadAll(io.LimitReader(r.Body,128))
 return e==nil&&r.StatusCode==200&&strings.TrimSpace(string(b))==id
}
func run() error {
 rootFlag:=flag.String("root","","Game directory (default: executable directory)")
 entry:=flag.String("entry","index.html","Runtime entry (CI only: professional.html)")
 serveOnly:=flag.Bool("serve-only",false,"Do not open browser")
 flag.Parse()
 if *entry!="index.html"&&*entry!="professional.html"{return fmt.Errorf("invalid game entry")}
 exe,e:=os.Executable();if e!=nil{return e}
 root:=*rootFlag;if root==""{root=filepath.Dir(exe)}
 root,e=filepath.Abs(root);if e!=nil{return e}
 index:=filepath.Join(root,*entry)
 id,e:=digest(index);if e!=nil{return fmt.Errorf("Missing game files. Extract the entire ZIP first: %w",e)}
 for _,name:=range []string{"nl-assets","ad-art"}{
  s,e:=os.Stat(filepath.Join(root,name));if e!=nil||!s.IsDir(){return fmt.Errorf("Missing folder: %s",name)}
 }
 l,e:=net.Listen("tcp4",address)
 if e!=nil {
  if !*serveOnly&&ready(id){return openBrowser(origin+"/index.html")}
  return fmt.Errorf("Port 18765 is in use. Close the other game/server; do not change the port (saved games depend on it).")
 }
 defer l.Close()
 handler:=http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){
  w.Header().Set("X-Content-Type-Options","nosniff")
  if r.Host!=address{http.Error(w,"Invalid host",http.StatusForbidden);return}
  if r.Method!="GET"&&r.Method!="HEAD"{http.Error(w,"Method not allowed",http.StatusMethodNotAllowed);return}
  if r.URL.Path==health{w.Header().Set("Cache-Control","no-store");fmt.Fprintln(w,id);return}
  if r.URL.Path=="/"||r.URL.Path=="/index.html"{
   w.Header().Set("Cache-Control","no-store");w.Header().Set("Content-Type","text/html; charset=utf-8")
   http.ServeFile(w,r,index);return
  }
  rel:=strings.TrimPrefix(r.URL.Path,"/")
  if !fs.ValidPath(rel)||strings.ContainsAny(rel,"\\:")||!(strings.HasPrefix(rel,"nl-assets/")||strings.HasPrefix(rel,"ad-art/")){http.NotFound(w,r);return}
  full:=filepath.Join(root,filepath.FromSlash(rel))
  st,e:=os.Stat(full);if e!=nil||!st.Mode().IsRegular(){http.NotFound(w,r);return}
  if strings.HasPrefix(rel,"nl-assets/"){w.Header().Set("Cache-Control","public, max-age=31536000, immutable")}else{w.Header().Set("Cache-Control","no-cache")}
  http.ServeFile(w,r,full)
 })
 srv:=&http.Server{Handler:handler,ReadHeaderTimeout:5*time.Second,IdleTimeout:60*time.Second}
 done:=make(chan error,1);go func(){done<-srv.Serve(l)}()
 for i:=0;i<50;i++{if ready(id){if !*serveOnly{if e=openBrowser(origin+"/index.html");e!=nil{srv.Close();return e}};return <-done};time.Sleep(100*time.Millisecond)}
 srv.Close();return fmt.Errorf("Local server failed readiness check")
}
func main(){if e:=run();e!=nil{showError(e.Error());os.Exit(1)}}
