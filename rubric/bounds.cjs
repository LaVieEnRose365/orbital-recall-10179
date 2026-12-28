const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),E=require(path.join(root,'reference/engine.js')),M=require(path.join(root,'input/mission.js'));
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root,'input/mission.json'))),M);
const report={seed:10179,segments:0,intersections:0,pivotCases:0,flightRuns:0,comparedFrames:0};
let n=report.seed;
function rnd(){n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
const P=()=>({x:rnd()*340-170,y:rnd()*260-130});
const clamp=t=>Math.max(0,Math.min(1,t));
for(let i=0;i<12000;i++){
 const p=P(),q=P(),a=P(),b=P(),r=5+rnd()*27;
 const X=p.x-a.x,Y=p.y-a.y,dx=q.x-b.x-X,dy=q.y-b.y-Y;
 const u=clamp(-(X*dx+Y*dy)/(dx*dx+dy*dy));
 const d=Math.hypot(X+u*dx,Y+u*dy);
 const t=E.contact(p,q,a,b,r);
 assert.equal(t!==null,d<=r);
 if(t!==null){assert(t<=u+1e-9&&t>=0);if(t>0)assert(Math.abs(Math.hypot(X+t*dx,Y+t*dy)-r)<1e-7);report.intersections++}
 report.segments++;
}
for(let degree=-60;degree<=60;degree++){
 for(const y of [106,270,434]){
  const s=E.create();s.angle=degree*Math.PI/180;s.ship.y=y;const v=E.pivot(s);
  const length=Math.hypot(v.x-94,v.y-y);
  assert(v.x<=884+1e-7&&v.y>=76-1e-7&&v.y<=464+1e-7&&length<=782+1e-7);
  assert(Math.min(Math.abs(v.y-76),Math.abs(v.y-464),Math.abs(v.x-884),Math.abs(length-782))<1e-7);
  report.pivotCases++;
  E.launch(s);E.steer(s,540-y);const huge=E.create();huge.ship.y=y;huge.angle=s.angle;
  E.launch(huge);E.steer(huge,540-y);E.travel(huge,2500,0,2500/M.speed);
  for(let i=0;i<400&&s.probe;i++){E.tick(s);report.comparedFrames++}
  assert.equal(s.probe,null);assert.equal(s.score,huge.score);
  assert.deepEqual(s.history.map(v=>[v.id,v.leg,v.score]),huge.history.map(v=>[v.id,v.leg,v.score]));
  report.flightRuns++;
 }
}
report.errors=0;
console.log(JSON.stringify(report));
