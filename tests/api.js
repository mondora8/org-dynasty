const R=require('../api/_rules.js'),g=require('../public/engine.js'),assert=require('assert');
const P=async b=>{const r=await fetch('http://127.0.0.1:4555/api/league',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});return{s:r.status,...await r.json()}};
const play=(c,v,op,x={})=>P({op,code:v.code,token:c,week:v.S&&v.S.week,season:v.S&&v.S.season,...x});
(async()=>{
 const a=await P({op:'create',name:'Alpha <b>',pace:'fast',open:true}),code=a.view.code;assert.equal(a.view.seats[0].name,'Alpha b');
 assert((await P({op:'list'})).leagues.some(l=>l.code===code));
 assert.equal(a.view.level,'mixed');assert.equal((await play(a.token,a.view,'level',{v:'toString'})).s,400);assert.equal((await play(a.token,a.view,'level',{v:'elite'})).view.level,'elite');
 // one manager against seven bots
 {const c=await P({op:'create',name:'Glasswing',pace:'fast'});let r=await play(c.token,c.view,'start');assert.equal(r.s,200,r.error);assert.equal(new Set(r.view.S.orgs.map(o=>o.name)).size,8);assert(r.view.S.orgs.slice(1).every(o=>g.persona(o)&&!o.roster[0]));assert.equal((await play(c.token,r.view,'level',{v:'easy'})).s,400);
  const t={...r.view.S.orgs[0],style:'even'};g.aiDraft(t,r.view.S.market);for(const p of t.roster)await play(c.token,r.view,'sign',{h:p.h});for(const k in t.staff)await play(c.token,r.view,'staff',{k,v:t.staff[k]});
  for(let w=1;w<=8;w++){r=await play(c.token,r.view,'ready',{v:true});assert.equal(r.s,200,r.error);assert.equal(r.view.last.week,w)}assert.equal(r.view.phase,'end');
  assert.equal((await play(c.token,r.view,'level',{v:'easy'})).s,200);r=await play(c.token,r.view,'ready',{v:true});assert.equal(r.view.S.season,2);assert(r.view.S.orgs.slice(1).every(o=>o.skill==='easy'));await play(c.token,r.view,'leave')}
 const joins=await Promise.all(['Bravo','Cygnet','Delta'].map(name=>P({op:'join',code,name})));joins.forEach(j=>assert.equal(j.s,200,j.error));assert.equal(new Set(joins.map(j=>j.view.seat)).size,3);
 assert.equal((await P({op:'join',code,name:'bravo'})).s,400);assert.equal((await play('wrong',a.view,'poll')).s,403);assert.equal((await play(joins[0].token,a.view,'level',{v:'easy'})).s,400);assert.equal((await play(joins[0].token,a.view,'start')).s,400);
 let s=await play(a.token,a.view,'start');assert.equal(s.view.S.orgs.length,8);assert.equal((await P({op:'join',code,name:'Late'})).s,400);
 const T=[a.token,...joins.sort((x,y)=>x.view.seat-y.view.seat).map(j=>j.token)];
 // blind draft + cheating
 const m=s.view.S.market;s=await play(T[0],s.view,'sign',{h:m[0].h});assert.equal(s.view.S.orgs[0].coins,1000-m[0].cost);
 let o=await play(T[1],s.view,'poll');assert.equal(o.view.S.orgs[0].roster[0],null);assert.equal(o.view.S.orgs[0].coins,1000);assert(!JSON.stringify(o).includes('"key"'));
 for(const[op,x]of[['sign',{h:m[0].h}],['sign',{h:'Nobody'}],['build',{k:'__proto__'}],['build',{k:'constructor'}],['staff',{k:'coach',v:'toString'}],['seat',{a:0,b:9}],['release',{a:-1}],['ready',{v:true}],['coins',{}],['sign',{h:m[1].h,week:2}]])assert.equal((await play(T[0],s.view,op,x)).s,400,op+JSON.stringify(x));
 await play(T[0],s.view,'undo');
 const turn=async t=>{let v=(await play(t,{code},'poll')).view;if(v.S.week===1&&v.S.phase==='plan'){const pick=g.newSeason({name:'x',pool:[]},true);const org=g.ROLES&&pick.orgs[0];const tmp=JSON.parse(JSON.stringify(v.S.orgs[v.seat]));tmp.style='even';g.aiDraft(tmp,v.S.market);for(const p of tmp.roster){const r=await play(t,v,'sign',{h:p.h});assert.equal(r.s,200,r.error)}for(const k in tmp.staff)await play(t,v,'staff',{k,v:tmp.staff[k]})}
  else if(v.S.phase==='plan'&&!v.S.orgs[v.seat].fac.bootcamp&&v.S.orgs[v.seat].coins>=200){const r=await play(t,v,'build',{k:'bootcamp'});assert.equal(r.s,200,r.error)}
  return play(t,v,'ready',{v:true})};
 for(let w=1;w<=8;w++){const r=await Promise.all(T.map(turn));r.forEach(x=>assert.equal(x.s,200,x.error));const v=(await play(T[0],{code},'poll')).view;assert.equal(v.last.week,w);assert.equal(v.S.week,Math.min(8,w+1));assert(v.S.orgs.every(o=>!o.fair.length))}
 let v=(await play(T[2],{code},'poll')).view;assert.equal(v.phase,'end');assert(v.S.orgs.every(o=>o.w+o.d+o.l===8));
 await Promise.all(T.slice(0,3).map(t=>play(t,{code},'ready',{v:true})));const lv=await play(T[3],{code},'leave');assert(lv.left);
 v=(await play(T[0],{code},'poll')).view;assert.equal(v.S.season,2);assert(v.S.orgs[0].coins===1000&&v.S.orgs[3].bot);
 assert((await play(T[0],{code,},'poll',{rev:(await play(T[0],{code},'poll')).rev})).same);
 for(const t of T.slice(0,3))await play(t,{code},'leave');assert.equal((await play(T[0],{code},'poll')).s,404);
 // deadlines: idle managers, partial drafts
 for(let k=0;k<25;k++){const{L}=R.create('One','fast',false);R.join(L,'Two');R.act(L,0,{op:'start'},0);const S=()=>L.S,w={week:1,season:1};R.act(L,0,{op:'sign',h:'Vexolite',...w},0);R.act(L,0,{op:'sign',h:'Kragspit',...w},0);if(k%2)R.act(L,0,{op:'build',k:'house',...w},0);
  assert(!R.advance(L,10));let now=3e5;assert(R.advance(L,now));if(!(k%2))assert(L.S.orgs[0].roster.some(p=>p.h==='Vexolite'));
  while(L.phase==='plan'){now+=3e5;assert(R.advance(L,now));for(const o of L.S.orgs){assert(!g.flags(o,9).length);assert(!g.rosterErrors(o.roster).length)}}
  assert(R.view(L,1,now).seats[0].away);assert(!R.advance(L,now+9e9));R.act(L,1,{op:'ready',v:true},now);assert(R.advance(L,now));assert.equal(L.S.season,2)}
 console.log('api ok')})().catch(e=>{console.error(e);process.exit(1)});
