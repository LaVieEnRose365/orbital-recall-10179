/* 独立于 DOM 的确定性模拟。只接收逻辑世界的坐标。 */
(function(root) {
  'use strict';
  const M=typeof module!=='undefined' && module.exports ? require('../input/mission.js') : root.MISSION;
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
  const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const mix=(a,b,u)=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u});
  const round=n=>Math.round(n*10000)/10000;
  const loc=(a)=>({x:round(a.x),y:round(a.y)});
  function at(t,time) {
    return {x:t[1],y:t[2]+t[4]*Math.sin(Math.PI*2*(time/t[5]+t[6]))};
  }
  // 把靶的运动从探针运动中减掉。求线段首次进入合并半径的参数，端点和相切都有效。
  function contact(p,q,a,b,r) {
    const x=p.x-a.x, y=p.y-a.y;
    const dx=q.x-b.x-x, dy=q.y-b.y-y;
    const c=x*x+y*y-r*r, v=dx*dx+dy*dy, dot=x*dx+y*dy;
    if(c<=1e-8) return 0;
    if(v<1e-18 || dot>=0) return null;
    const disc=dot*dot-v*c;
    if(disc < -1e-8) return null;
    const u=c/(-dot+Math.sqrt(Math.max(0,disc)));
    return u<=1+1e-10?clamp(u,0,1):null;
  }
  function create(caseIndex=null) {
    const lab=caseIndex!==null;
    return {mode:lab?'lab':'game',caseIndex,phase:'ready',wave:0,score:0,shots:0,serial:0,
      angle:0,ship:{x:M.launcher[0],y:M.launcher[1]},step:0,ticks:0,clock:0,
      hit:{},probe:null,past:null,history:[],summary:[],pause:false,aimAt:null,segments:[],
      targets:lab?[['T',M.lab.target,0,M.lab.radius,0,1,0]]:M.waves[0].targets};
  }
  function aim(s,x,y) {
    if(s.mode!=='game'||s.pause||s.phase!=='ready')return;
    const max=M.aimLimit*Math.PI/180;
    s.angle=clamp(Math.atan2(y-s.ship.y,Math.max(1,x-s.ship.x)),-max,max);
  }
  function pivot(s){
    const dx=Math.cos(s.angle),dy=Math.sin(s.angle);
    let d=Math.min(M.range,(M.limit[0]-s.ship.x)/dx);
    if(Math.abs(dy)>1e-9)d=Math.min(d,((dy<0?M.limit[1]:M.limit[2])-s.ship.y)/dy);
    return {x:s.ship.x+dx*d,y:s.ship.y+dy*d};
  }
  function launch(s){
    if(s.pause||s.phase!=='ready'||s.probe)return false;
    const lab=s.mode==='lab';
    const from=lab?{x:M.lab.start,y:0}:{...s.ship};
    const turn=lab?{x:M.lab.turn,y:0}:pivot(s);
    s.probe={id:++s.serial,leg:'out',origin:from,pos:{...from},turn,seen:new Set(),score:0,home:null};
    s.phase='flight';s.shots++;s.past=null;return true;
  }
  function steer(s,y){
    if(s.mode==='game'&&!s.pause&&s.probe?.leg==='out')s.ship.y=clamp(y,M.shipMin,M.shipMax);
  }
  function sweep(s,q,leg,t0,t1) {
    const f=s.probe,p=f.pos,lab=s.mode==='lab',candidates=[];
    for(const target of s.targets){
      const id=target[0],key=f.id+'|'+id+'|'+leg;
      if(f.seen.has(key))continue;
      const a=at(target,t0),b=at(target,t1);
      const u=contact(p,q,a,b,target[3]+(lab?M.lab.probeRadius:M.radius));
      if(u!==null)candidates.push({id,key,u,point:mix(a,b,u)});
    }
    candidates.sort((a,b)=>a.u-b.u||a.id.localeCompare(b.id));
    for(const h of candidates){
      f.seen.add(h.key);
      const pts=M.points[leg];
      s.hit[h.id]=(s.hit[h.id]||0)|(leg==='out'?1:2);
      f.score+=pts;s.score+=pts;
      s.history.push({wave:s.wave+1,shot:f.id,id:h.id,leg,delta:pts,score:s.score,
        t:round(t0+(t1-t0)*h.u),...loc(h.point)});
    }
    if(lab)s.segments.push({leg,from:p.x,to:q.x,score:s.score});
    f.leg=leg;f.pos=q;
  }
  function finish(s) {
    const f=s.probe;
    s.past={id:f.id,origin:f.origin,turn:f.turn,home:{...f.home},score:f.score,time:s.clock};
    s.probe=null;
    if(s.mode==='lab'){s.phase='done';return}
    s.phase='ready';
    if(s.shots===M.shots){
      const missed=s.targets.filter(t=>!s.hit[t[0]]).map(t=>t[0]);
      const score=s.score-s.summary.reduce((a,b)=>a+b.score,0);
      s.summary.push({wave:s.wave+1,missed,score,covered:s.targets.length-missed.length});
      s.phase=s.wave===M.waves.length-1?'done':'between';
    }
  }
  // 不丢弃穿过折返点的剩余路程。按各段所占的步长比例同步插值移动靶。
  function travel(s,d,t0,t1){
    if(s.pause||!s.probe||d<=0||!Number.isFinite(d))return;
    let remaining=d,elapsed=0;
    while(s.probe&&remaining>1e-9){
      const f=s.probe,back=f.leg==='back',dest=back?f.home:f.turn;
      const len=dist(f.pos,dest),chunk=Math.min(remaining,len),arrived=len<=remaining+1e-9;
      const pt=arrived?{...dest}:mix(f.pos,dest,chunk/len);
      sweep(s,pt,f.leg,t0+(t1-t0)*elapsed/d,t0+(t1-t0)*(elapsed+chunk)/d);
      remaining-=chunk;elapsed+=chunk;
      if(!arrived)break;
      if(back)finish(s);
      else {f.leg='back';f.home=s.mode==='lab'?{x:M.lab.start,y:0}:{...s.ship}}
    }
  }
  function tick(s,dir=0) {
    if(s.pause||s.mode!=='game'||!['ready','flight'].includes(s.phase))return;
    const old=s.clock;s.ticks++;s.clock=s.ticks/M.hz;
    if(dir!==0){
      const max=M.aimLimit*Math.PI/180;
      if(s.phase==='ready')s.angle=clamp(s.angle+dir*0.76/M.hz,-max,max);
      else steer(s,s.ship.y+dir*M.moveSpeed/M.hz);
    }
    if(s.probe)travel(s,M.speed/M.hz,old,s.clock);
  }
  function next(s){
    if(s.pause||s.phase!=='between')return false;
    s.wave++;s.phase='ready';s.ticks=0;s.clock=0;s.shots=0;
    s.ship={x:M.launcher[0],y:M.launcher[1]};s.angle=0;s.targets=M.waves[s.wave].targets;
    s.past=null;s.hit={};return true;
  }
  function sample(s){
    if(s.mode!=='lab'||s.pause||s.phase==='done')return false;
    if(!s.probe)launch(s);
    const data=M.lab.cases[s.caseIndex];
    if(data.travel)travel(s,data.travel,s.clock,s.clock+1);
    else{
      const [leg,x]=data.path[s.step];
      if(leg==='back')s.probe.home={x:M.lab.start,y:0};
      sweep(s,{x,y:0},leg,s.clock,s.clock+1);
      if(s.step===data.path.length-1)finish(s);
    }
    s.step++;s.clock++;return true;
  }
  function snapshot(s){
    const f=s.probe;
    return {mode:s.mode,caseIndex:s.caseIndex,phase:s.phase,wave:s.wave+1,ticks:s.ticks,
      paused:s.pause,shots:s.shots,launches:s.serial,score:s.score,covered:Object.keys(s.hit).length,
      missed:s.summary.reduce((a,b)=>a+b.missed.length,0),ship:loc(s.ship),
      probe:f?{id:f.id,leg:f.leg,...loc(f.pos),turn:loc(f.turn)}:null,
      steps:s.step,segments:s.segments.map(o=>({...o})),hits:s.history.map(o=>({...o})),
      waves:s.summary.map(o=>({...o,missed:[...o.missed]}))};
  }
  const API={create,aim,pivot,launch,steer,tick,travel,contact,at,next,sample,snapshot};
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  else root.OrbitEngine=API;
})(typeof globalThis==='undefined'?this:globalThis);
