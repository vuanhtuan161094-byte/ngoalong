use macroquad::prelude::*;
use serde::Deserialize;
use std::sync::atomic::{AtomicU32,Ordering};
static FRAMES:AtomicU32=AtomicU32::new(0);
#[no_mangle] pub extern "C" fn nl_frames()->u32 {FRAMES.load(Ordering::Relaxed)}
#[derive(Deserialize)] struct Trace {width:i32,height:i32,pages:usize,#[serde(rename="atlasSize")] atlas_size:f32,frames:Vec<Frame>}
#[derive(Deserialize)] struct Frame {commands:Vec<Command>}
#[derive(Deserialize)] struct Command {page:usize,x:f32,y:f32,w:f32,h:f32,m:[f32;6],alpha:f32}
fn conf()->Conf {Conf{window_title:"NL V2 WASM replay".into(),window_width:1232,window_height:560,high_dpi:false,window_resizable:false,..Default::default()}}
#[macroquad::main(conf)]
async fn main(){
 let t:Trace=serde_json::from_slice(&load_file("trace.json").await.unwrap()).unwrap();
 assert_eq!((t.width,t.height),(1232,560));
 let mut textures=Vec::new();
 for i in 0..t.pages {let data=load_file(&format!("atlas-{i}.png")).await.unwrap();let v=Texture2D::from_file_with_format(&data,Some(ImageFormat::Png));v.set_filter(FilterMode::Linear);textures.push(v);}
 let frames:Vec<Vec<Mesh>>=t.frames.iter().map(|f|f.commands.iter().map(|d|{
  let color=Color::new(1.,1.,1.,d.alpha);
  let vertices=[(0.,0.),(d.w,0.),(d.w,d.h),(0.,d.h)].iter().map(|&(x,y)|Vertex::new(d.m[0]*x+d.m[2]*y+d.m[4],d.m[1]*x+d.m[3]*y+d.m[5],0.,(d.x+x)/t.atlas_size,(d.y+y)/t.atlas_size,color)).collect();
  Mesh{vertices,indices:vec![0,1,2,0,2,3],texture:Some(textures[d.page].clone())}
 }).collect()).collect();
 loop {let i=FRAMES.load(Ordering::Relaxed) as usize;clear_background(BLACK);for m in &frames[i%frames.len()]{draw_mesh(m)};FRAMES.fetch_add(1,Ordering::Relaxed);next_frame().await;}
}
