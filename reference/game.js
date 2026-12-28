(function(){
  'use strict';
  const $=id=>document.getElementById(id), E=OrbitEngine, M=MISSION, A=SpaceArt;
  const field=$('field'),g=field.getContext('2d',{alpha:false});
  const aqua='#65ffea',gold='#ffd263',cream='#fff9e5',ink='#081b34',TAU=Math.PI*2;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let s=E.create(),parked=null,bg=null,bgID=-1,portrait=false,press=null,keys=new Set(),sound=false,audio=null;
  let last=performance.now(),acc=0,stamp='',firstHit=0;
  function icon(el,name){$(el).querySelector('use').setAttribute('href','#'+name)}
  function modeLab(){return s.mode==='lab'}
  function active(){return !s.pause&&!$('guide').open}
  function intro(){keys.clear();press=null;last=performance.now();acc=0;firstHit=s.history.length;stamp='';paint()}
  function text(id,v){if($(id).textContent!==String(v))$(id).textContent=v}
  function show(id,visible){$(id).hidden=!visible}
  function pad(x,n=2){return String(x).padStart(n,'0')}
  function tone(kind){
    if(!sound||!audio)return;
    const now=audio.currentTime;
    const [start,end,volume,duration]={fire:[780,120,.046,.18],out:[460,890,.041,.1],back:[820,1180,.037,.11],home:[340,80,.035,.18],ui:[600,380,.026,.08]}[kind];
    const node=audio.createOscillator(),amp=audio.createGain();
    node.type='sine';node.frequency.setValueAtTime(start,now);
    node.frequency.exponentialRampToValueAtTime(end,now+duration);
    amp.gain.setValueAtTime(.0001,now);amp.gain.exponentialRampToValueAtTime(volume,now+.009);
    amp.gain.exponentialRampToValueAtTime(.0001,now+duration);
    node.connect(amp).connect(audio.destination);node.start(now);node.stop(now+duration+.02);
  }
  for(const str of M.tips){const li=document.createElement('li');li.textContent=str;$('tips').append(li)}
  for(const [i,row] of M.lab.cases.entries())$('case').add(new Option(row.name,i));
  for(let i=0;i<M.shots;i++){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 26 38');
    svg.innerHTML='<path d="M13 2 24 33 13 27 2 33Z" stroke="#14243a" stroke-width="2.5" stroke-linejoin="round" fill="#ff713c"/><path d="m13 9 1 15-8 5Z" fill="#ffd469"/><path d="m13 19 3 6h-6Z" fill="#14243a"/>';
    $('ammo').append(svg);
  }
  function resize(){
    portrait=getComputedStyle($('stage')).getPropertyValue('--upright').trim()==='1';
    const d=Math.min(2,Math.max(1.5,window.devicePixelRatio||1));
    field.width=Math.round(field.clientWidth*d);field.height=Math.round(field.clientHeight*d);
    stamp='';paint();
  }
  function line(a,b,color,w=2,dash=[],off=0){
    g.save();g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineWidth=w;
    g.lineCap='round';g.setLineDash(dash);g.lineDashOffset=off;g.strokeStyle=color;g.stroke();g.restore();
  }
  function pl(x,y,draw){
    g.save();g.translate(x,y);if(portrait)g.rotate(Math.PI/2);draw();g.restore();
  }
  function tag(x,y,str,color,scale=1){
    pl(x,y,()=>{
      g.scale(scale,scale);g.font='bold 14px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
      const w=g.measureText(str).width+16;
      g.fillStyle='#08172ce8';g.beginPath();g.roundRect(-w/2,-12,w,24,8);g.fill();
      g.lineWidth=1.25;g.strokeStyle=color+'aa';g.stroke();g.fillStyle=color;g.fillText(str,0,0);
    });
  }
  function reticle(p,angle,col){
    g.save();g.translate(p.x,p.y);g.rotate(angle);
    g.lineWidth=2;g.strokeStyle=col;
    for(let i=0;i<4;i++){
      g.rotate(Math.PI/2);g.beginPath();g.arc(0,0,14,-.48,.48);g.stroke();
      line({x:11,y:0},{x:18,y:0},col,1.6);
    }
    A.C(g,0,0,2.5,col);g.restore();
  }
  function guide(a,b,col,secs) {
    const dx=b.x-a.x,dy=b.y-a.y;
    const theta=Math.atan2(dy,dx);const L=Math.hypot(dx,dy);
    if(L<12)return;
    g.save();g.translate(a.x,a.y);g.rotate(theta);
    const drift=motion.matches?0:(secs*40%118);
    for(let x=52+drift;x<L-14;x+=118){
      g.beginPath();g.moveTo(x-5,-4);g.lineTo(x,0);g.lineTo(x-5,4);
      g.strokeStyle=col;g.lineWidth=1.9;g.stroke();
    }
    g.restore();
  }
  function trail(out,origin,turn,now,home,col,age) {
    const offset=portrait?-8:8;
    if(out){
      line(origin,now,'#038ca783',7);line(origin,now,aqua,2.4);
      line(now,turn,'#86f9f994',1.4);
    }else{
      line(origin,turn,'#43d8ced6',2);
      const a={x:turn.x,y:turn.y+offset},b={x:now.x,y:now.y+offset};
      line(a,b,col,4,[.1,8]);line(b,home,'#ffd37599',2,[.1,7]);
    }
    if(out){line({x:turn.x,y:turn.y+offset},{x:home.x,y:home.y+offset},gold+'99',1.8,[.1,8])}
    const from=out?turn:now;
    guide(from,home,gold,age);
    reticle(turn,Math.atan2(turn.y-origin.y,turn.x-origin.x),out?aqua:gold);
  }
  function feedback(s){
    for(const h of s.history.slice(-8)){
      if(h.wave!==s.wave+1)continue;
      const dt=s.clock-h.t;if(dt<0||dt>.85)continue;
      const color=h.leg==='out'?aqua:gold;
      g.save();g.globalAlpha=Math.min(1,(.85-dt)*5);
      if(!motion.matches){
        if(dt<.36){g.globalAlpha*=1-dt/.36;A.C(g,h.x,h.y,23+dt*94,null,color,2.3);g.globalAlpha=Math.min(1,(.85-dt)*5)}
        for(let i=0;i<10&&dt<.43;i++){
          const a=i*TAU/10+.7,r=25+dt*(i%2?93:55);
          A.star(g,h.x+Math.cos(a)*r,h.y+Math.sin(a)*r,3.6*(1-dt/.43),color);
        }
      }
      const f=motion.matches?0:20*dt;
      const x=portrait?h.x+42+f:h.x,y=portrait?h.y:h.y-40-f;
      tag(x,y,(h.leg==='out'?'去 +1':'回 +2'),color,portrait?1.15:1.05);
      g.restore();
    }
  }
  function labView(){
    const X=x=>105+(x-30)*3.9, cy=270,home={x:X(30),y:cy},turn={x:X(220),y:cy};
    const pt=s.probe?.pos.x??30,q={x:X(pt),y:cy};
    line(home,turn,'#d4ffff55',1.5);
    s.segments.forEach(seg=>{
      const out=seg.leg==='out',y=cy+(out?-7:7);
      line({x:X(seg.from),y},{x:X(seg.to),y},out?aqua:gold,out?3:4,out?[]:[.1,9]);
    });
    for(const [x,label] of [[30,'起点 30'],[140,'标靶 140'],[220,'折返 220']]){
      const tx=X(x);
      line({x:tx,y:cy-69},{x:tx,y:cy+69},'#eaf4ff77',1,[4,6]);
      tag(tx,cy+(portrait?-94:91),label,cream,portrait?1.32:1.07);
    }
    A.ship(g,home.x,cy,0,0);A.drone(g,X(140),cy,0,s.hit.T||0,26,'T');
    reticle(turn,0,gold);
    if(s.probe)A.probe(g,q.x,cy,s.step*.7,s.probe.leg==='back');
    if(s.hit.T)tag(X(140),cy+(portrait?94:-73),s.hit.T===3?'去 +1  回 +2':'去 +1',s.hit.T===3?gold:aqua,portrait?1.38:1.1);
  }
  function board(){
    const w=field.width,h=field.height;
    if(w<2||h<2)return;
    g.setTransform(1,0,0,1,0,0);
    if(portrait)g.setTransform(0,-h/960,w/540,0,0,h);
    else g.setTransform(w/960,0,0,h/540,0,0);
    g.lineCap='round';g.lineJoin='round';
    if(!bg||bgID!==s.wave){bg=A.backdrop(s.wave);bgID=s.wave}
    g.drawImage(bg,0,0,960,540);
    if(modeLab()){labView();return}
    const f=s.probe,t=motion.matches?0:s.clock;
    const turn=f?.turn||E.pivot(s);
    const shipA=f?Math.atan2(turn.y-s.ship.y,turn.x-s.ship.x):s.angle;
    if(s.phase==='ready'){
      if(s.past&&s.clock-s.past.time<.58){
        g.save();g.globalAlpha=Math.max(0,1-(s.clock-s.past.time)/.58)*.8;
        line(s.past.origin,s.past.turn,aqua,2);line(s.past.turn,s.past.home,gold,3,[.1,8]);g.restore();
      }
      line(s.ship,turn,'#3ffbe74d',4);line(s.ship,turn,'#83fff1b3',1.45);
      guide(s.ship,turn,'#aafdf3cc',t);
      reticle(turn,s.angle,aqua);
    }
    if(f){
      const back=f.leg==='back',dest=f.home||s.ship;
      trail(!back,f.origin,f.turn,f.pos,dest,gold,t);
      // 接应点始终有独立边缘标记，即使两程完全重合也能辨认。
      for(const side of [-1,1]){
        const y=dest.y+side*(portrait?45:32),x=portrait?58:17;
        line({x,y},{x:x+12,y},gold,3);
        line({x,y},{x,y:y-side*16},gold,3);
        A.poly(g,[x+3,y-side*20,x+14,y-side*14,x+14,y-side*26],gold,ink,1);
      }
      const phi=Math.atan2(dest.y-f.turn.y,dest.x-f.turn.x);
      g.save();g.translate(f.turn.x,f.turn.y);g.rotate(phi);
      for(let i=0;i<2;i++){
        const x=i*8+23;line({x:x-4,y:12},{x,y:8},gold,2.3);line({x,y:8},{x:x-4,y:4},gold,2.3);
      }g.restore();
    }
    for(const target of s.targets){
      const p=E.at(target,s.clock),key=target[0],mask=s.hit[key]||0;
      A.drone(g,p.x,p.y,t,mask,target[3],key);
      if(mask){
        const label=['','去','回','双'][mask],color=[cream,aqua,gold,cream][mask];
        tag(p.x+(portrait?-34:0),p.y+(portrait?0:34),label,color,portrait?1:.8);
      }
    }
    A.ship(g,s.ship.x,s.ship.y,shipA,t);
    if(f)A.probe(g,f.pos.x,f.pos.y,t*9,f.leg==='back');
    feedback(s);
  }
  function setPause(value){
    if($('guide').open||['between','done'].includes(s.phase))return;
    s.pause=value;keys.clear();press=null;stamp='';acc=0;last=performance.now();
    if(value)tone('ui');paint();
  }
  function boot(){
    s=E.create();parked=null;intro();field.focus({preventScroll:true});
  }
  function finalPanel(){
    const isPause=s.pause,between=s.phase==='between';
    const summary=E.snapshot(s),row=s.summary[s.summary.length-1];
    text('overline',isPause?'PAUSE':between?'WAVE '+pad(s.wave+1)+'  /  03':'MISSION REPORT');
    text('headline',isPause?'飞行暂停':between?'第 '+(s.wave+1)+' 波完成':'三波飞行结束');
    text('summary',isPause?'当前得分 '+s.score+'，继续后从原位置恢复。':between?
      '本波 '+row.score+' 分，命中 '+row.covered+' 个靶，漏标 '+row.missed.length+' 个。':
      '总分 '+s.score+'  ·  命中 '+(19-summary.missed)+'/19  ·  漏标 '+summary.missed);
    $('results').replaceChildren();
    if(!isPause&&!between){
      for(const w of s.summary){
        const el=document.createElement('div');
        el.textContent=pad(w.wave)+'  '+M.waves[w.wave-1].name+'　'+w.score+' 分　漏标 '+w.missed.length;
        $('results').append(el);
      }
    }
    text('proceed',isPause?'继续飞行':between?'进入下一波':'再玩一局');
    show('restart',isPause||between);text('restart',modeLab()?'重置训练':'整局重开');
  }
  function paint(){
    board();
    const lab=modeLab(),f=s.probe,open=s.pause||(!lab&&['between','done'].includes(s.phase));
    const sig=[s.mode,s.wave,s.phase,s.pause,s.score,s.shots,s.step,s.caseIndex,f?.leg,portrait,open].join('|');
    if(stamp===sig)return;stamp=sig;
    text('score',pad(s.score,4));text('wave',pad(s.wave+1));text('sector',M.waves[s.wave].name);
    text('coverage',Object.keys(s.hit).length);text('total','/ '+s.targets.length);text('left',M.shots-s.shots);
    Array.from($('ammo').children).forEach((node,i)=>node.classList.toggle('used',i>=M.shots-s.shots));
    show('deck',!lab);show('training',lab);show('wavePanel',!lab);show('labPanel',lab);show('labStats',lab);
    $('mode').querySelector('span').textContent=lab?'回到游戏':'训练场';$('mode').setAttribute('aria-pressed',String(lab));
    $('mode').title=lab?'回到游戏':'进入训练场';$('mode').disabled=open;
    $('pause').setAttribute('aria-pressed',String(s.pause));$('pause').disabled=['between','done'].includes(s.phase);
    $('pause').setAttribute('aria-label',s.pause?'继续':'暂停');$('pause').title=(s.pause?'继续':'暂停')+' (P)';
    $('fire').disabled=s.phase!=='ready'||s.pause;
    $('fire').querySelector('span').textContent=f?(f.leg==='out'?'飞行中':'回收中'):'发射探针';
    icon('pause',s.pause?'i-play':'i-pause');
    show('cover',open);if(open)finalPanel();
    $('status').dataset.leg=f?.leg||'ready';
    show('status',!open);
    const info=lab?(s.phase==='done'?'已回收 · 总分 '+s.score:s.step?'去程 · 已得 '+s.score+' 分':'按「下一步」开始'):
      f?(f.leg==='out'?'去程 · 拖动改变接应点':'回程 · 航线已锁定'):
      s.past?'回收成功 · 本发 +'+s.past.score:'探针就绪';
    text('status',info);
    text('mouse',lab?'训练进度与正式对局分开保存':portrait?'轻触发射，飞出后拖动接应':'移动瞄准，点击发射');
    $('hint').querySelector('.keys').hidden=lab;
    if(lab){
      const num=M.lab.cases[s.caseIndex].path?.length||1;
      text('steps',s.step+' / '+num+' 步');text('labStats','X = '+(s.probe?.pos.x??30)+'　·　得分 '+s.score);
      text('step',s.phase==='done'?'再练一次':'下一步');
      for(const k of ['step','case','resetLab'])$(k).disabled=s.pause;
    }
    text('live',open?$('headline').textContent+' '+$('summary').textContent:info+'，总分 '+s.score);
  }
  function fire(){
    if(!active()||modeLab()||!E.launch(s))return;
    keys.clear();tone('fire');paint();
  }
  function advance(){
    if(!active())return;
    if(s.pause)return;
    if(modeLab()){
      if(s.phase==='done'){s=E.create(s.caseIndex);intro();return}
      E.sample(s);tone('ui');paint();
    }else if(s.phase==='between'){E.next(s);intro()}
    else if(s.phase==='done')boot();
    else fire();
  }
  function resume(){
    if(s.pause)setPause(false);else advance();
    if(!modeLab())field.focus({preventScroll:true});
  }
  function exportFile(){
    const j=E.snapshot(s);
    const link=document.createElement('a');
    link.download='orbital-recall-'+(modeLab()?'lab-'+(s.caseIndex+1):'wave-'+(s.wave+1))+'.json';
    const url=URL.createObjectURL(new Blob([JSON.stringify(j,null,2)+'\n'],{type:'application/json'}));
    link.href=url;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  $('export').onclick=$('save').onclick=exportFile;
  $('mode').onclick=()=>{
    if(modeLab()){s=parked;parked=null}else {parked=s;s=E.create(0);$('case').value='0'}
    intro();
  };
  $('case').onchange=()=>{s=E.create(Number($('case').value));intro()};
  $('resetLab').onclick=()=>{s=E.create(s.caseIndex);intro()};
  $('step').onclick=advance;
  $('proceed').onclick=resume;$('restart').onclick=()=>modeLab()?$('resetLab').onclick():boot();
  $('sound').onclick=()=>{
    try{
      if(!audio)audio=new AudioContext();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      sound=!sound;tone('ui');icon('sound',sound?'i-sound':'i-muted');
      $('sound').setAttribute('aria-pressed',String(sound));$('sound').title=sound?'关闭音效':'开启音效';
      $('sound').setAttribute('aria-label',$('sound').title);
    }catch(e){$('sound').title='当前浏览器不支持音效';$('sound').disabled=true}
  };
  $('pause').onclick=()=>setPause(!s.pause);
  $('help').onclick=()=>{press=null;keys.clear();$('guide').showModal()};
  $('close').onclick=$('ack').onclick=()=>$('guide').close();
  $('guide').onclose=()=>{last=performance.now();acc=0;paint()};
  $('fire').onclick=()=>{fire();field.focus({preventScroll:true})};
  function world(ev){
    const r=field.getBoundingClientRect(),u=(ev.clientX-r.left)/r.width,v=(ev.clientY-r.top)/r.height;
    return portrait?{x:(1-v)*960,y:u*540}:{x:u*960,y:v*540};
  }
  field.addEventListener('pointerdown',ev=>{
    if(modeLab()||!active()||ev.button!==0||!ev.isPrimary||!['ready','flight'].includes(s.phase))return;
    ev.preventDefault();field.focus({preventScroll:true});field.setPointerCapture(ev.pointerId);
    const p=world(ev);press={id:ev.pointerId,y:p.y,start:s.ship.y,aim:s.phase==='ready'&&ev.pointerType!=='mouse'};
    if(s.phase==='ready'){E.aim(s,p.x,p.y);if(!press.aim)fire()}
  });
  field.addEventListener('pointermove',ev=>{
    if(modeLab()||!active()||!ev.isPrimary)return;
    const p=world(ev);
    if(press?.id===ev.pointerId){
      if(press.aim)E.aim(s,p.x,p.y);
      else if(s.phase==='flight')E.steer(s,press.start+p.y-press.y);
    }else if(ev.pointerType==='mouse'&&!press&&s.phase==='ready'&&!ev.buttons)E.aim(s,p.x,p.y);
  });
  field.addEventListener('pointerup',ev=>{
    if(ev.pointerId!==press?.id)return;
    const aim=press.aim;press=null;
    if(aim&&active()){const p=world(ev);E.aim(s,p.x,p.y);fire()}
  });
  for(const name of ['pointercancel','lostpointercapture'])field.addEventListener(name,e=>{if(e.pointerId===press?.id)press=null});
  const dirs=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyW','KeyS','KeyA','KeyD'];
  window.addEventListener('keydown',ev=>{
    if($('guide').open||ev.altKey||ev.metaKey||ev.ctrlKey||ev.target.tagName==='SELECT')return;
    if(ev.code==='KeyP'||ev.code==='Escape'){
      ev.preventDefault();if(!ev.repeat)setPause(!s.pause);return;
    }
    if(ev.code==='Space'){
      if(ev.target.tagName==='BUTTON'&&!['fire','step'].includes(ev.target.id))return;
      ev.preventDefault();if(!ev.repeat&&!s.pause&&(modeLab()||s.phase==='ready'))advance();return;
    }
    if(dirs.includes(ev.code)&&!modeLab()&&active()){
      ev.preventDefault();keys.add(ev.code);
    }
  });
  window.addEventListener('keyup',ev=>keys.delete(ev.code));
  window.addEventListener('blur',()=>{press=null;keys.clear()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&s.phase==='flight'&&!modeLab()&&!$('guide').open)setPause(true);
    acc=0;last=performance.now();
  });
  function loop(now) {
    const dt=Math.max(0,Math.min(.12,(now-last)/1000));last=now;
    if(active()&&!modeLab()&&['flight','ready'].includes(s.phase)){
      const before=!!s.probe;acc+=dt;
      const left=['ArrowUp','ArrowLeft','KeyW','KeyA'].some(k=>keys.has(k));
      const right=['ArrowDown','ArrowRight','KeyS','KeyD'].some(k=>keys.has(k));
      while(acc>=1/M.hz){E.tick(s,Number(right)-Number(left));acc-=1/M.hz}
      for(;firstHit<s.history.length;firstHit++)tone(s.history[firstHit].leg);
      if(before&&!s.probe){keys.clear();tone('home')}
      paint();
    }
    requestAnimationFrame(loop);
  }
  new ResizeObserver(resize).observe($('stage'));resize();requestAnimationFrame(loop);
})();
