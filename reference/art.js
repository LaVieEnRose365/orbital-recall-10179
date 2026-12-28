/* 所有场景由本文件绘制。静态星空只在切换波次时生成。 */
(function(root){
  'use strict';
  const TAU=Math.PI*2;
  function random(seed){
    let n=seed>>>0;
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
  }
  const C=(ctx,x,y,r,fill,stroke,w=1)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
  };
  function poly(g,pts,color,stroke,width=1) {
    g.beginPath();for(let i=0;i<pts.length;i+=2)i?g.lineTo(pts[i],pts[i+1]):g.moveTo(pts[i],pts[i+1]);
    g.closePath();g.fillStyle=color;g.fill();
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
  }
  function glow(g,x,y,r,c){
    const h=g.createRadialGradient(x,y,0,x,y,r);
    h.addColorStop(0,c);h.addColorStop(1,'rgba(0,0,0,0)');C(g,x,y,r,h);
  }
  function star(g,x,y,r,ink){
    g.save();g.translate(x,y);g.scale(r,r);
    poly(g,[0,-1.3,.14,-.16,.84,0,.14,.14,0,1.3,-.14,.14,-.84,0,-.14,-.16],ink);
    g.restore();
  }
  function skyCloud(g,wave){
    const im=document.createElement('canvas');
    im.width=640;im.height=360;
    const raw=im.getContext('2d'),pixels=raw.createImageData(640,360),buf=pixels.data;
    const roll=random(45671+wave*406),field=new Float32Array(65536);
    for(let i=0;i<field.length;i++)field[i]=roll();
    function noise(x,y) {
      let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
      u*=u*(3-2*u);v*=v*(3-2*v);
      const row=(b&255)*256,row2=((b+1)&255)*256;
      const col=a&255,col2=(a+1)&255;
      return (1-v)*(field[row+col]*(1-u)+field[row+col2]*u)+v*(field[row2+col]*(1-u)+field[row2+col2]*u);
    }
    for(let j=0;j<360;j++)for(let i=0;i<640;i++){
      const x=i/640,y=j/360,k=(j*640+i)*4;
      let n=0,f=4,a=.56;
      for(let z=0;z<7;z++){n+=a*noise(x*f+.7,y*f*.7+4);f*=2.13;a*=.515}
      const band=y-.79+x*.61+.27*(n-.54)+.06*Math.sin(x*9);
      const haze=Math.exp(-band*band*16)*(.5+n)*Math.pow(Math.max(0,n-.12),1.75);
      const ridge=Math.exp(-Math.abs(band)*21)*Math.max(0,n-.18);
      const other=Math.exp(-Math.pow((y+.42*x-.97)*3.9,2))*n;
      const island=Math.max(0,1-Math.hypot((x-.68)*1.1,y-.32));
      const edge=1-.45*Math.pow(Math.hypot(x-.5,y-.5)*1.48,2);
      const grain=roll()*3-1;
      const a1=(14+island*12+haze*21+ridge*24+other*30)*edge+grain;
      const a2=(26+island*17+haze*82+ridge*98+other*12)*edge+grain;
      const a3=(55+island*29+haze*108+ridge*119+other*66)*edge+grain;
      buf[k]=a1+(wave===2?haze*60:0);
      buf[k+1]=a2+(wave===1?other*40:0);
      buf[k+2]=a3;buf[k+3]=255;
    }
    raw.putImageData(pixels,0,0);
    g.drawImage(im,0,0,960,540);
  }
  function planet(g,wave){
    const roll=random(788);
    const pal=[
      ['#ffeca2','#ffb257','#ed6943','#c54344','#692f58','#261f49','#ffcc78'],
      ['#caffef','#62dad6','#229cc3','#2675ac','#344370','#171e4c','#8aebff'],
      ['#ffe0bc','#ff8a9f','#e95889','#b23d78','#513064','#1e1743','#ff9dba']
    ][wave];
    const R=104;
    g.save();g.translate(813,88);g.rotate(-.34);
    g.globalCompositeOperation='screen';glow(g,0,-8,224,pal[3]+'70');g.globalCompositeOperation='source-over';
    function ring(a,b,T,from,to){
      g.beginPath();g.ellipse(0,1,a,b,0,from,to);
      const grad=g.createLinearGradient(-a,0,a,0);
      grad.addColorStop(0,pal[6]);grad.addColorStop(.34,pal[1]);grad.addColorStop(.73,pal[4]);grad.addColorStop(1,pal[1]);
      g.strokeStyle=grad;g.lineWidth=T;g.stroke();
    }
    const arcs=[[166,37,1],[172,39,4],[183,42,12],[194,44,.8],[199,45,3],[208,48,.7]];
    for(const a of arcs)ring(...a,Math.PI,TAU);
    C(g,0,0,R+1,pal[0]);g.save();g.beginPath();g.arc(0,0,R,0,TAU);g.clip();
    const fill=g.createLinearGradient(-35,-104,12,106);
    pal.slice(0,6).forEach((c,i)=>fill.addColorStop(i/5,c));
    g.fillStyle=fill;g.fillRect(-112,-112,224,224);
    for(let i=0;i<76;i++){
      const y=roll()*226-124,height=roll()**3*13+.6;
      g.globalAlpha=.09+roll()*.28;g.fillStyle=pal[Math.floor(roll()*5)];
      g.beginPath();g.moveTo(-112,y);
      g.bezierCurveTo(-65,y+12,64,y+19,112,y-2);g.lineTo(112,y+height);
      g.bezierCurveTo(67,y+21+height,-62,y+11+height,-112,y+height);g.fill();
    }
    g.globalAlpha=.75;
    const shade=g.createRadialGradient(-76,-60,30,-76,-60,171);
    shade.addColorStop(0,pal[0]+'66');shade.addColorStop(.53,pal[3]+'00');shade.addColorStop(.82,pal[5]+'b5');shade.addColorStop(1,'#12193b');
    g.fillStyle=shade;g.fillRect(-110,-110,220,220);
    g.globalAlpha=.76;g.beginPath();g.moveTo(17,-114);g.bezierCurveTo(74,-65,101,57,-72,111);
    g.lineTo(105,111);g.lineTo(126,-110);g.fillStyle='#141c42ad';g.fill();
    for(let i=0;i<3200;i++){g.globalAlpha=roll()*.12;C(g,roll()*214-107,roll()*216-108,roll()*.86,pal[0])}
    g.restore();
    g.beginPath();g.arc(0,0,R,-3.56,-1.56);g.strokeStyle=pal[0];g.lineWidth=2.1;g.stroke();
    for(const a of arcs)ring(...a,0,Math.PI);
    g.restore();
  }
  function rock(g,x,y,r,spin,seed,opacity=1){
    const roll=random(seed);
    g.save();g.translate(x,y);g.rotate(spin);g.scale(r/52,r/52);g.globalAlpha=opacity;
    g.lineJoin='round';
    const pts=[-53,-8,-43,-29,-29,-42,-5,-46,19,-39,41,-22,49,2,39,31,20,46,-12,49,-38,29,-43,10];
    poly(g,pts,'#202743','#0d1830',3.5);
    poly(g,[-53,-8,-43,-29,-29,-42,-5,-46,19,-39,41,-22,23,-21,10,-13,-15,-20,-34,3,-44,11],'#58688f');
    poly(g,[-43,-29,-29,-42,-5,-46,19,-39,4,-31,-18,-29,-27,-22,-35,-22,-45,-14],'#9597b2');
    poly(g,[-53,-8,-43,-29,-29,-42,-5,-46,19,-39,3,-40,-26,-37,-39,-26,-47,-8],'#edb491');
    poly(g,[0,-15,24,-23,41,-22,49,2,39,31,20,46,14,17,25,-3,12,-4],'#131d36');
    poly(g,[-41,9,-14,-17,-1,-9,0,10,-13,12,-24,27,-38,22],'#333d64');
    poly(g,[-16,46,-11,32,4,31,19,45,-5,49],'#121932');
    for(let i=0;i<6;i++){
      const u=(roll()-.5)*54,v=(roll()-.5)*52,m=roll()*7+1.5;
      C(g,u,v+1.6,m,'#7781a0');C(g,u,v,m,'#18223e');C(g,u+.6,v+.9,m*.7,'#2f3860');
    }
    g.restore();
  }
  function backdrop(wave){
    const c=document.createElement('canvas');c.width=1920;c.height=1080;
    const g=c.getContext('2d');g.scale(2,2);skyCloud(g,wave);
    const rand=random(3119+wave*17);
    for(let i=0;i<1860;i++){
      const x=rand()*960,y=rand()*540,r=.25+rand()**8*1.1;
      g.globalAlpha=.2+rand()*.66;C(g,x,y,r,i%5===0?'#87daff':i%7===0?'#ffd999':'#e0ecff');
    }
    g.globalAlpha=1;
    for(let i=0;i<42;i++){
      const x=rand()*960,y=rand()*540,r=1.7+rand()**2*4;
      glow(g,x,y,4*r,'#72caff72');star(g,x,y,r,i%7?'#dffaff':'#ffda98');
    }
    for(const [x,y,size] of [[271,76,61],[724,387,45],[110,397,27],[467,160,32],[260,89,22],[633,487,52]]){
      const grad=g.createLinearGradient(x,y,x+size,y-size*.52);
      grad.addColorStop(0,'#a9e5ffab');grad.addColorStop(1,'#b1cefa00');
      poly(g,[x,y,x+size,y-size*.52,x+.9,y+1],grad);
    }
    planet(g,wave);
    g.save();g.translate(154,113);g.rotate(-.65);glow(g,0,0,74,'#579aff88');
    let moon=g.createLinearGradient(-24,-18,17,17);moon.addColorStop(0,'#b1faff');moon.addColorStop(.3,'#568bc5');moon.addColorStop(1,'#22365c');
    C(g,0,0,21,moon);C(g,4,2,18.8,'#1e3459');C(g,-2,-8,5,'#284165');C(g,7,2,3,'#23395d');g.restore();
    for(let i=0;i<32;i++){
      const x=rand()*970,y=467+.09*x+rand()*72-29;
      rock(g,x,y,2+rand()**2*13,rand()*4,i+12,.55);
    }
    for(const [x,y,r,a,s,op] of [[-6,470,84,.37,8,1],[72,519,42,-.4,58,1],[131,456,16,1.2,81,.92],[61,411,10,1.2,65,.76],[201,469,7,0,11,.6],[3,126,22,.72,70,.72],[918,436,43,-.34,13,.99],[967,526,104,-.59,39,1],[860,492,24,-.63,123,1],[889,385,10,-.4,42,.82],[796,411,8,-.67,5,.7],[649,204,6,.5,5,.55],[654,57,9,.44,9,.65]])rock(g,x,y,r,a,s,op);
    const v=g.createLinearGradient(0,0,0,540);
    v.addColorStop(0,'#071328ac');v.addColorStop(.21,'#081c3900');v.addColorStop(.78,'#081c3900');v.addColorStop(1,'#071327bd');
    g.fillStyle=v;g.fillRect(0,0,960,540);
    return c;
  }
  const ink='#091629';
  function ship(g,x,y,a,t){
    g.save();g.translate(x,y);g.rotate(a);g.lineJoin='round';g.lineCap='round';g.scale(1.02,1.02);
    glow(g,-30,0,45,'#47e4ff6e');
    for(const sign of [-1,1]){
      g.save();g.scale(1,sign);
      const tail=10+Math.sin(t*32)*3;
      poly(g,[-24,7,-36,8,-41-tail,12,-35,16,-24,16],'#31bce2');
      poly(g,[-23,9,-31,9,-32-tail,12,-30,14,-23,14],'#bdfffd');
      poly(g,[13,3,-14,30,-29,31,-22,11,-28,5,-4,0],'#f65a35',ink,2.6);
      poly(g,[-10,13,-20,26,-26,28,-24,23,-17,14],'#ffc561');
      poly(g,[-15,17,-15,23,-22,26,-20,20],'#fdf4db');
      poly(g,[-15,7,-23,16,-30,16,-31,8,-28,5],'#879eb9',ink,2);
      poly(g,[-9,11,-20,15,-17,6,-5,4],'#1e3153',ink,1.6);
      g.restore();
    }
    poly(g,[-24,-8,-13,-13,3,-11,30,-3,35,0,30,3,3,11,-13,13,-24,8,-21,0],'#fff4ce',ink,2.7);
    poly(g,[-22,1,1,3,30,1,9,8,-12,11,-22,7],'#9fb7cb');
    poly(g,[12,-8,31,-2,34,0,30,2,12,6,19,0],'#ff6836');
    poly(g,[1,-8,14,-3,18,0,11,4,-2,6,-10,2,-10,-5],'#204166',ink,1.8);
    poly(g,[-7,-5,0,-6,12,-2,5,0,-8,0],'#6ce3ec');poly(g,[-7,-4,-1,-5,4,-4,-5,-2],'#fffdeb');
    poly(g,[-22,-6,-14,-5,-15,5,-22,6,-19,0],'#ff6738',ink,1.4);
    g.restore();
  }
  function drone(g,x,y,t,state,r,id){
    g.save();g.translate(x,y);g.scale(r/21,r/21);g.lineJoin='round';
    const core=['#ff593b','#48ecda','#ffca58','#93f5de'][state];
    glow(g,0,0,41,core+'63');
    g.save();g.rotate(t*.46+(id.charCodeAt(0)%3)*1.8);
    for(let i=0;i<3;i++){
      g.rotate(TAU/3);
      poly(g,[-6,-14,-10,-24,-5,-28,5,-28,10,-24,6,-14],'#415c78',ink,2.2);
      poly(g,[-8,-23,-4,-27,4,-27,8,-23,6,-21,-6,-21],state?core:'#ffc86c');
      poly(g,[-4,-20,4,-20,3,-15,-3,-15],ink);
    }g.restore();
    C(g,0,0,21,'#344564',ink,2.1);C(g,0,-1,19.2,'#9eb5c0');C(g,0,-1,17.2,'#17263f');
    g.lineWidth=3.7;
    for(let i=0;i<4;i++){const a=i*TAU/4+t*.24;
      g.beginPath();g.arc(0,-.5,16.6,a+.12,a+1.45);g.strokeStyle=state?core:'#ff7845';g.stroke()}
    C(g,0,0,12.6,'#401d33',ink,1.5);
    C(g,0,0,10.7,core);C(g,0,0,7.7,state===3?'#043f4a':'#952a29');
    C(g,0,0,5.4,state?core:'#ffe4a6');C(g,-1,-1,2.6,'#fffcdb');
    if(state===3){C(g,0,0,10.6,'#105555');g.beginPath();g.moveTo(-5,0);g.lineTo(-1,4);g.lineTo(6,-4);g.strokeStyle='#bbfff1';g.lineWidth=3;g.stroke()}
    g.restore();
  }
  function probe(g,x,y,a,back){
    g.save();g.translate(x,y);g.rotate(a);g.lineJoin='round';
    const c=back?'#ffcd59':'#4af9ee';
    glow(g,0,0,28,c+'cc');
    poly(g,[-14,-10,-1,-8,11,-1,11,1,-1,8,-14,10,-5,0],c,ink,2);
    poly(g,[-11,-8,5,-2,8,0,-4,0],'#fffafb');C(g,1,0,3,'#fffbed',ink,1.6);g.restore();
  }
  root.SpaceArt={backdrop,ship,drone,probe,C,glow,star,poly};
})(globalThis);
