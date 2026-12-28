(function(){
 'use strict';
 const E=OrbitEngine;
 const samples=[
  {name:'高速穿靶',x:[220,30],score:[1,3]},
  {name:'靶心停留',x:[140,140,140,220,30],score:[1,1,1,1,3]},
  {name:'同程复扫',x:[220,139,141,220,30],score:[1,1,1,1,3]},
  {name:'一步折返',x:[220,30],score:[1,3]}
 ];
 function equal(a,b){return JSON.stringify(a)===JSON.stringify(b)}
 function inspect(v){
   if(v?.mode!=='lab'||!Number.isInteger(v.caseIndex)||!samples[v.caseIndex])return '需要训练场记录';
   const exp=samples[v.caseIndex];
   if(!Array.isArray(v.segments)||v.segments.length!==exp.score.length)return '航段数有误或未走完';
   let x=30;
   for(const [i,item] of v.segments.entries()){
     if(item.from!==x||item.to!==exp.x[i]||item.leg!==(i===exp.score.length-1?'back':'out'))return '第 '+(i+1)+' 段路径有误';
     if(item.score!==exp.score[i])return '第 '+(i+1)+' 段应为 '+exp.score[i]+' 分，实得 '+item.score+' 分';
     x=item.to;
   }
   if(v.phase!=='done'||v.probe!==null||v.launches!==1||v.score!==3)return '回收、发射数或终分有误';
   if(!Array.isArray(v.hits)||!equal(v.hits.map(h=>[h.shot,h.id,h.leg,h.delta,h.score]),[[1,'T','out',1,1],[1,'T','back',2,3]]))return '命中明细与单次往返不符';
   return '';
 }
 const $=id=>document.getElementById(id);
 $('file').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   let msg='';
   try{
     if(f.size>1000000)throw Error();
     const data=JSON.parse(await f.text()),rows=Array.isArray(data)?data:[data];
     if(!rows.length)throw Error();
     if(Array.isArray(data)&&(!equal(rows.map(v=>v.caseIndex),[0,1,2,3])))msg='批量文件应依次包含四个案例';
     for(const [i,v] of rows.entries()){
       if(msg)break;const problem=inspect(v);
       if(problem)msg='记录 '+(i+1)+'，'+problem;
     }
   }catch{msg='无法读取，请检查 JSON 结构与大小。'}
   $('outcome').className=msg?'bad':'';
   $('outcome').textContent=msg?'未通过 · '+msg:'通过 · 航段、得分、命中明细与回收状态一致';
 };
 const close=(a,b)=>a!==null&&Math.abs(a-b)<1e-7;
 function run(){
  const checks=[];
  const test=(label,pass)=>checks.push({label,pass:!!pass});
  const P=(x,y=0)=>({x,y});
  const hit=(a,b,c,d,r)=>E.contact(a,b,c,d,r);
  test('高速跨过圆心时，首次接触在 x = 132',close(hit(P(30),P(220),P(140),P(140),8),102/190));
  test('两端都在外部，恰好相切仍计入',close(hit(P(-10,5),P(10,5),P(0),P(0),5),.5));
  test('偏离切线 0.01 的线段不计入',hit(P(-10,5.01),P(10,5.01),P(0),P(0),5)===null);
  test('靶心内零位移有效',hit(P(0),P(0),P(0),P(0),1)===0);
  test('靶外零位移无效',hit(P(2),P(2),P(0),P(0),1)===null);
  test('终点刚接触时计入',close(hit(P(0),P(9),P(10),P(10),1),1));
  test('向远处飞离的线段不延长至身后',hit(P(8),P(18),P(0),P(0),5)===null);
  test('移动靶横穿静止探针，归一接触时刻 0.4',close(hit(P(0),P(0),P(-10),P(10),2),.4));
  test('同速同向且有间隔的两者不相交',hit(P(0),P(10),P(7),P(17),3)===null);
  const labs=[];
  for(let i=0;i<samples.length;i++){
    const s=E.create(i),exp=samples[i],scores=[];
    for(let k=0;k<10&&E.sample(s);k++)scores.push(s.score);
    const v=E.snapshot(s);labs.push(v);
    test(exp.name+' · 每步累计分',equal(scores,i===3?[3]:exp.score));
    test(exp.name+' · 航段、明细、位置与回收',inspect(v)==='');
    test(exp.name+' · 封口后再走一步不增分',E.sample(s)===false&&equal(E.snapshot(s),v));
  }
  const bad=JSON.parse(JSON.stringify(labs[1]));bad.segments[2].score=2;
  test('故意让停留多得 1 分，可定位第 3 段',inspect(bad).includes('第 3 段'));
  const s=E.create();
  test('初始状态只有一个发射口、0 分、无飞行物',s.score===0&&s.shots===0&&!s.probe);
  test('水平射程终点为 (876,270)',equal(E.pivot(s),P(876,270)));
  test('一次发射后连续两次输入都被拒绝',E.launch(s)&&!E.launch(s)&&!E.launch(s)&&s.shots===1);
  for(let i=0;i<60;i++)E.tick(s);
  s.pause=true;const frozen=E.snapshot(s);
  for(let i=0;i<120;i++)E.tick(s,1);
  E.steer(s,432);E.launch(s);test('暂停 120 步，发射与接应输入不改变状态',equal(E.snapshot(s),frozen));
  s.pause=false;
  for(let i=0;i<300&&s.probe;i++)E.tick(s);
  test('水平实飞依次经过 C、D、D、C',equal(s.history.map(h=>h.id),['C','D','D','C']));
  test('一发回收得 6 分、覆盖 2 靶',s.score===6&&Object.keys(s.hit).length===2&&s.phase==='ready');
  const same=E.create();E.launch(same);E.travel(same,2000,0,1);
  test('一大步跨过转向和回收，分数与固定步一致',same.score===s.score&&!same.probe);
  E.launch(same);E.travel(same,2000,1,2);
  test('另一发能再次得分，覆盖靶数仍为 2',same.score===12&&Object.keys(same.hit).length===2);
  const bend=E.create();E.launch(bend);E.steer(bend,900);E.travel(bend,783,0,1);E.steer(bend,111);
  test('接应点限位且折返后锁定',bend.probe.leg==='back'&&bend.probe.home.y===434&&bend.ship.y===434);
  E.travel(bend,900,1,2);test('改变接应点后仍能安全回收',!bend.probe&&bend.phase==='ready');
  const split=E.create();E.launch(split);split.targets=[['Z',876,270,8,0,1,0]];E.travel(split,790,0,1);
  test('折返点重合靶，双程各计一次',split.score===3&&split.history.length===2);
  for(const [x,y] of [[566,95],[590,455]]){
    E.aim(s,x,y);E.launch(s);for(let i=0;i<360&&s.probe;i++)E.tick(s);
  }
  test('首波三发能清场，18 分、零漏标',s.phase==='between'&&s.score===18&&s.summary[0].missed.length===0);
  test('波间不能开火，也不能直接跳过新波次',!E.launch(s)&&E.next(s)&&!E.next(s)&&s.shots===0&&s.score===18);
  for(let i=0;i<2;i++){
    for(let j=0;j<3;j++){E.launch(s);for(let k=0;k<340&&s.probe;k++)E.tick(s)}
    if(i===0)E.next(s);
  }
  const last=E.snapshot(s);
  test('第三波第九发回收后才结算',last.phase==='done'&&last.launches===9&&last.waves.length===3);
  test('各波命中与漏标数合计 19',last.missed+last.waves.reduce((v,w)=>v+w.covered,0)===19);
  test('漏标等于各波靶数减去实际不同靶数',last.missed===19-new Set(last.hits.map(h=>h.wave+h.id)).size);
  test('总分等于各命中明细之和',last.score===last.hits.reduce((a,h)=>a+(h.leg==='out'?1:2),0));
  test('每发、每靶、每航段只有一次命中',new Set(last.hits.map(h=>[h.shot,h.id,h.leg].join('/'))).size===last.hits.length);
  test('结算后再次发射与换波均无效',!E.launch(s)&&!E.next(s)&&equal(E.snapshot(s),last));
  const again=E.snapshot(E.create());test('新局清空分数、命中、发射历史与波次汇总',!again.score&&!again.covered&&!again.launches&&!again.waves.length&&!again.hits.length);
  $('list').replaceChildren();
  for(const c of checks){
    const li=document.createElement('li'),strong=document.createElement('b');
    strong.textContent=c.pass?'通过':'失败';if(!c.pass)li.className='bad';
    li.append(strong,document.createTextNode(c.label));$('list').append(li);
  }
  $('total').textContent=checks.filter(c=>c.pass).length+' / '+checks.length+' 项通过';
 }
 $('run').onclick=run;run();
})();
