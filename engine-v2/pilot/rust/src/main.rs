use macroquad::prelude::*;
use serde::Deserialize;
use std::{fs,path::PathBuf,time::Instant};
#[derive(Deserialize)]
struct Trace {width:i32,height:i32,pages:usize, #[serde(rename="atlasSize")] atlas_size:f32,frames:Vec<Frame>}
#[derive(Deserialize)]
struct Frame {commands:Vec<Command>}
#[derive(Deserialize)]
struct Command {page:usize,x:f32,y:f32,w:f32,h:f32,m:[f32;6],alpha:f32}
fn root()->PathBuf {PathBuf::from(std::env::args().nth(1).expect("trace directory"))}
fn trace()->Trace {serde_json::from_slice(&fs::read(root().join("trace.json")).unwrap()).unwrap()}
fn conf()->Conf {let t=trace();Conf{window_title:"NL V2 native image-layer replay".into(),window_width:t.width,window_height:t.height,high_dpi:false,window_resizable:false,..Default::default()}}
fn pct(mut xs:Vec<f64>)->f64 {xs.sort_by(|a,b|a.total_cmp(b));xs[((xs.len() as f64*0.95).ceil() as usize).saturating_sub(1)]}
#[macroquad::main(conf)]
async fn main(){
 let t=trace();let dir=root();let textures:Vec<_>=(0..t.pages).map(|i|{let v=Texture2D::from_file_with_format(&fs::read(dir.join(format!("atlas-{i}.png"))).unwrap(),Some(ImageFormat::Png));v.set_filter(FilterMode::Linear);v}).collect();
 let frames:Vec<Vec<Mesh>>=t.frames.iter().map(|f|f.commands.iter().map(|d|{
  let color=Color::new(1.,1.,1.,d.alpha);
  let vertices=[(0.,0.),(d.w,0.),(d.w,d.h),(0.,d.h)].iter().map(|&(x,y)|Vertex::new(d.m[0]*x+d.m[2]*y+d.m[4],d.m[1]*x+d.m[3]*y+d.m[5],0.,(d.x+x)/t.atlas_size,(d.y+y)/t.atlas_size,color)).collect();
  Mesh{vertices,indices:vec![0,1,2,0,2,3],texture:Some(textures[d.page].clone())}
 }).collect()).collect();
 let draw=|idx:usize|{clear_background(BLACK);for m in &frames[idx%frames.len()]{draw_mesh(m)}};
 let warm=Instant::now();let mut i=0;
 while warm.elapsed().as_secs_f64()<2. {draw(i);i+=1;next_frame().await}
 let start=Instant::now();let mut last=start;let mut intervals=vec![];let mut submit=vec![];i=0;
 while start.elapsed().as_secs_f64()<8. {let a=Instant::now();draw(i);submit.push(a.elapsed().as_secs_f64()*1000.);i+=1;next_frame().await;let now=Instant::now();intervals.push(now.duration_since(last).as_secs_f64()*1000.);last=now}
 let elapsed=start.elapsed().as_secs_f64();
 draw(0);get_screen_data().export_png(dir.join("macroquad-layer.png").to_str().unwrap());
 let report=serde_json::json!({"mode":"macroquad-native","frames":i,"fps":i as f64/elapsed,"frameP95Ms":pct(intervals),"submitP95Ms":pct(submit),"atlasRgbaBytes":t.pages as u64*t.atlas_size as u64*t.atlas_size as u64*4,"renderer":"native runner; inspect glxinfo","classification":"IMAGE_LAYER_REPLAY_NOT_FULL_GAME"});
 fs::write(dir.join("rust-metrics.json"),serde_json::to_string_pretty(&report).unwrap()).unwrap();println!("{}",report);
}
