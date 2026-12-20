const {createCanvas}=require('@napi-rs/canvas'),sharp=require('sharp'),fs=require('fs');
const ids=["A12","A13","A15","B07","C04","C07","C09","C10","C15","C16","D03","D04","D10","D11","D14","D16","E01","E02","E03","E04","E05","E06","E07","E08","E09","E10","E11","E12","E13","E14","E15","E16"],colors='ff9333 ff3150 5cf7ed 6bcaff ffd746 ff6627 a98af8 ff9f55 66ffda ff304e fff6ca 40ccba cf6bff 4ad6ff ffa949 916bff ffe77a ff721e 62ebff 48ffb0 ff504b c784ff ffc66e 40dbcb a7d6a2 529fff b055ff ff5622 edb540 ffe26b 4feaff ff517f'.split(' ');
(async()=>{for(let b=0;b<8;b++){
let c=createCanvas(2048,2048),g=c.getContext('2d'),pi=Math.PI,T=2*pi;
for(let j=0;j<4;j++)for(let i=0;i<16;i++){
let k=b*4+j,id=ids[k],col='#'+colors[k],t=(i+.55)/16,u=Math.sqrt(t),a=Math.sin(pi*t)**.65,r=22+58*u;
g.save();g.translate((i%8)*256+128,(j*2+Math.floor(i/8))*256+128);g.globalCompositeOperation='lighter';g.lineJoin='round';g.lineCap='round';
function light(x,y,s,alpha=1){let h=g.createRadialGradient(x,y,0,x,y,s);h.addColorStop(0,'#fffada');h.addColorStop(.22,col+'ad');h.addColorStop(1,col+'00');g.globalAlpha=alpha*a;g.fillStyle=h;g.fillRect(x-s,y-s,2*s,2*s)}
function stroke(draw,w=2){g.beginPath();draw();for(let [v,op,cc] of [[w+7,.11,col],[w+3,.26,col],[w,.92,col],[w*.33,.94,'#fffbdc']]){g.globalAlpha=a*op;g.lineWidth=v;g.strokeStyle=cc;g.stroke()}}
function line(...p){stroke(()=>{g.moveTo(...p[0]);for(let z of p.slice(1))g.lineTo(...z)},3)}
function ring(R,n=0,rot=0){stroke(()=>{if(!n)g.arc(0,0,R,0,T);else for(let z=0;z<=n;z++)g.lineTo(Math.cos(rot+z*T/n)*R,Math.sin(rot+z*T/n)*R)})}
function repeat(n,fn){for(let z=0;z<n;z++){g.save();g.rotate(T*z/n);fn(z);g.restore()}}
light(0,0,40+30*a,.43);
if(k===0||k===1||k===10){g.rotate(k===1?-.75:.48);for(let z=-1;z<=1;z++){let x=z*22,y=-85+166*t;stroke(()=>{g.moveTo(x-8,y-34);g.quadraticCurveTo(x+18,y,x-6,y+37)},5);light(x-5,y+30,14)}if(k===0||k===10){g.rotate(-.48);if(k===0){light(0,15,40);for(let z=-2;z<=2;z++)light(z*18,-25+z*z*4,13)}else for(let s of [-1,1])line([s*58,-39],[s*16,-17],[s*34,-11],[s*51,-27])}}
if(k===2)for(let z=0;z<4;z++){let R=14+((t+z/4)%1)*76;stroke(()=>g.arc(-26,0,R,-1.2,1.2),3)}
if(k===3)repeat(6,()=>{line([0,0],[r,0]);for(let s of [-1,1])line([r*.49,0],[r*.76,s*16]);light(r,0,11)})
if(k===4||k===11){ring(r);ring(r-6,6,t);if(k===11)repeat(6,()=>{line([31,0],[r-6,0]);ring(32,6)});else line([-30,-23],[0,-35],[30,-23],[22,16],[0,39],[-22,16],[-30,-23])}
if([5,6,21,30].includes(k)){if(k===6)g.rotate(pi);for(let z=0;z<(k===30?3:2);z++){let y=38-76*t+z*19;line([-29,y],[0,y-18],[29,y])}if(k===21)ring(r,4);if(k===30){g.scale(1,.36);ring(r)}}
if(k===7)for(let s of [-1,1]){g.save();g.translate(s*t*44,0);g.rotate(s*t*.6);line([0,-42],[s*36,-26],[s*29,20],[0,44],[s*10,5],[-s*6,-8],[0,-42]);g.restore()}
if(k===8||k===18||k===31){repeat(k===8?8:k===18?12:6,()=>{stroke(()=>{g.moveTo(0,0);g.bezierCurveTo(-28,-35,-4,-r,0,-r);g.quadraticCurveTo(28,-35,0,0)},2)});if(k===31){ring(r+6);light(0,0,56)}}
if(k===9){g.rotate(t*4);stroke(()=>g.arc(0,0,56,-2.3,1.65),5);line([8,38],[-20,54],[6,72])}
if([12,13,19,22,23].includes(k)){g.rotate(t*2);ring(r);ring(r-7,k===12?4:6,t);ring(r-7,k===12?4:3,-t);repeat(k===23?6:4,()=>{light(r,0,16);if(k===13)line([r,0],[r+12,0]);if(k===22)line([21,0],[33,9],[55,0],[33,-9],[21,0])});if(k===19)ring(26,5,t)}
if(k===14){for(let z=-2;z<=2;z++){let y=30+Math.sin(t*5+z)*25;line([z*31,-68],[z*22,y]);light(z*22,y,15)}}
if([15,16,17,28,29].includes(k)){let n=[19,8,13,12,9][[15,16,17,28,29].indexOf(k)];light(0,0,80,1);if(k===29)g.rotate(-pi*.5);for(let z=0;z<n;z++){g.save();g.rotate(k===29?z*.23-.92:z*T/n+t*.23);let L=(60+32*Math.cos(z*17)**2)*u;line([L*t*.83,0],[L,0]);light(L,0,8);g.restore()}if(k===16||k===28)ring(r,k===16?4:0,t);if(k===17){g.scale(1,.27);ring(r)}}
if(k===20){g.rotate(t-.6);line([0,72],[0,-78],[-9,-51],[0,38],[9,-51],[0,-78]);line([-26,29],[26,29])}
if(k>=24&&k<=27){g.rotate(pi/4);ring(76,4);if(k>24)ring(83,4);repeat(k-23,()=>{let x=76*(1-t),y=76*t;light(x,y,22);line([x-9,y],[x+9,y]);line([x,y-9],[x,y+9])})}
for(let z=0;z<24;z++){let p=z*2.4+k*.27,R=24+(z*37%72)*u;light(R*Math.cos(p),R*Math.sin(p),2+z%5,.8)}
g.restore()}
let file='c2/FX'+b,buf=c.toBuffer('image/png');fs.writeFileSync(file+'.png',buf);await sharp(buf).resize(1536).webp({quality:96,alphaQuality:100}).toFile(file+'.webp')}})()
