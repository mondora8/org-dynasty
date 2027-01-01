/* ORG DYNASTY rules engine. No page code here: every coin, legality check and score is decided by these functions. */
const ROLES=['Duelist','Support','Flex','IGL','Sniper'],START=1000,WEEKS=8,BASE=150,PLACE=[100,70,50,30,20,10,0,0],TILT=.015;
const FAC={
 bootcamp:{n:'Bootcamp',c:200,d:'+1 form for all five starters'},
 lab:{n:'Analytics Lab',c:250,d:'−2 risk for every starter'},
 academy:{n:'Academy',c:300,d:'Youth pros cost 20% less'},
 media:{n:'Media Studio',c:350,d:'+10% weekly income'},
 house:{n:'Gaming House',c:500,d:'+1 form for all five starters, stacks with the Bootcamp'}};
const STAFF={
 coach:{n:'Coach',b:4,o:{opener:['Ines Varrow','+3 more on map 1'],closer:['Bram Oyelle','+3 more on map 3'],steady:['Kit Sandoval-Rhee','+1 more on every map']}},
 analyst:{n:'Analyst',b:2,o:{under:['Juno Pell','+3 more when you are the lower-rated org'],broker:['Tavi Lindqvale','Pros you sell return 85%, not 70%'],reader:['Oskar Dunmere','−1 risk for every starter']}},
 psych:{n:'Psychologist',b:3,o:{calm:['Dr. Leda Marsh','Bad swings stop at −12%, not −15%'],hype:['Dr. Cosmo Atwell','Good swings reach +18%, not +15%'],mend:['Dr. Wren Halloway','A loss never lowers form']}}};
const MAPS=['Salt Foundry','Glass Harbor','Cinder Yard','Night Depot','Copper Canal'];
const R=Math.random,ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=a=>a[Math.floor(R()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sum=a=>a.reduce((x,y)=>x+y,0);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=ri(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
const A='Moss,Quill,Brindle,Copper,Thistle,Velvet,Gravel,Lantern,Marrow,Pickle,Saffron,Tundra,Wobble,Yonder,Bramble,Cricket,Dapple,Ember,Fennel,Gusty,Hollow,Juniper,Kettle,Lichen,Nettle,Osprey,Pepper,Rumble,Sorrel,Turnip'.split(',');
const B='fang,jaw,wick,byte,mint,lox,vane,zip,dusk,kin,bolt,hex,nook,rift,spark,tide,volt,wisp,yard,zen'.split(',');
const OPENING=[['Vexolite','Duelist',200,9,7],['Kragspit','Duelist',135,6,5],['Pyrrik','Duelist',95,5,8,1],['Mosslight','Support',165,8,2],['Tendwell','Support',110,6,3],['Quillow','Support',90,4,2,1],['Ozmantle','Flex',180,8,4],['Fidgetron','Flex',105,5,5,1],['Grandvane','IGL',190,9,3],['Cobaltine','IGL',120,6,4],['Hushpoint','Sniper',150,7,4],['Lanternjaw','Sniper',100,5,6,1]].map(([h,role,cost,form,risk,y])=>({h,role,cost,form,risk,youth:!!y}));
function marketOk(m){const c=m.map(p=>p.cost).sort((a,b)=>a-b);
 return m.length===12&&new Set(m.map(p=>p.h)).size===12&&c[0]>=80&&c[11]<=300&&sum(c.slice(0,5))>=500&&sum(c.slice(-5))<=900&&ROLES.every(r=>m.filter(p=>p.role===r).length>=2)}
function makeMarket(taken,pool=[]){
 const used=new Set(taken),names=[];
 while(names.length<12){const h=pool.length?pool.shift():pick(A)+pick(B);if(!used.has(h)&&h.length<=12){used.add(h);names.push(h)}}
 for(;;){
  const roles=shuffle([...ROLES,...ROLES,pick(ROLES),pick(ROLES)]);
  const m=names.map((h,i)=>{const form=clamp(Math.round(6.2+(R()+R()-1)*4.2),2,10),risk=ri(1,9),youth=form<=6&&R()<.6;
   let cost=62+form*13+(5-risk)*2+ri(-8,8)+(form>=9&&R()<.3?ri(20,70):0);return{h,role:roles[i],cost:clamp(Math.round(cost/5)*5,80,300),form,risk,youth}});
  if(marketOk(m))return m.sort((a,b)=>ROLES.indexOf(a.role)-ROLES.indexOf(b.role)||b.cost-a.cost)}}
const price=(o,p)=>p.youth&&o.fac.academy?Math.round(p.cost*.8):p.cost;
const refund=(o,p)=>Math.floor(p.paid*(o.staff.analyst==='broker'?.85:.7));
const has=(l,r)=>l.some(p=>p.role===r);
function rosterErrors(l){const f=l.filter(Boolean),e=[];
 if(f.length<7)e.push(`${7-f.length} more ${f.length===6?'pro':'pros'} needed`);
 if(f.length>=6||f.length===7){if(!has(f,'IGL'))e.push('an IGL is required');if(!has(f,'Support'))e.push('a Support is required')}
 if(new Set(f.map(p=>p.h)).size<f.length)e.push('the same pro is signed twice');return e}
function synergy(s){const o=[];if(has(s,'IGL')&&has(s,'Support'))o.push(['IGL + Support',5]);if(s.filter(p=>p.role==='Duelist').length===2)o.push(['Two Duelists',3]);if(ROLES.every(r=>has(s,r)))o.push(['All five roles',8]);return o}
const effForm=(o,p)=>p.form+(o.fac.bootcamp?1:0)+(o.fac.house?1:0);
const effRisk=(o,s,p)=>Math.max(0,p.risk-(o.fac.lab?2:0)-(o.staff.analyst==='reader'?1:0)+(p.role==='Duelist'&&s.filter(q=>q.role==='Duelist').length>=2?2:0));
const staffPts=o=>sum(Object.keys(STAFF).map(k=>o.staff[k]?STAFF[k].b:0));
function rate(o,s=o.roster.slice(0,5).filter(Boolean)){
 return sum(s.map(p=>effForm(o,p)*(1-effRisk(o,s,p)*TILT/2)))+sum(synergy(s).map(x=>x[1]))+staffPts(o)}
function bestOrder(o,l=o.roster){let best=null,bv=-1;for(let a=0;a<6;a++)for(let b=a+1;b<7;b++){const s=l.filter((_,i)=>i!==a&&i!==b),v=rate(o,s);if(v>bv){bv=v;best=[...s,l[a],l[b]]}}return best}
function simMap(a,b,n){
 const one=(o,x)=>{const s=o.roster.slice(0,5);let tilt=null,t=0;const ps=s.map(p=>{let f=effForm(o,p);if(R()<effRisk(o,s,p)*TILT){f/=2;tilt=p.h}t+=f;return{h:p.h,v:f*(.75+R()*.5)}});
  t+=sum(synergy(s).map(z=>z[1]))+staffPts(o);const c=o.staff.coach;if(c==='steady')t+=1;if(c==='opener'&&n===0||c==='closer'&&n===2)t+=3;if(o.staff.analyst==='under'&&rate(o)<rate(x))t+=3;
  const lo=o.staff.psych==='calm'?-.12:-.15,hi=o.staff.psych==='hype'?.18:.15,sw=lo+R()*(hi-lo);return{s:Math.round(t*(1+sw)),sw,tilt,ps}};
 return[one(a,b),one(b,a)]}
function simMatch(a,b){const names=shuffle(MAPS),maps=[];let wa=0,wb=0;const mv=[{},{}];
 for(let n=0;n<3&&wa<2&&wb<2;n++){const[x,y]=simMap(a,b,n);if(x.s>y.s)wa++;else if(y.s>x.s)wb++;
  [x,y].forEach((z,i)=>z.ps.forEach(p=>mv[i][p.h]=(mv[i][p.h]||0)+p.v));maps.push({name:names[n],a:x.s,b:y.s,ta:x.tilt,tb:y.tilt})}
 const win=wa>wb?0:wb>wa?1:-1,pool=win<0?{...mv[0],...mv[1]}:mv[win],mvp=Object.entries(pool).sort((p,q)=>q[1]-p[1])[0][0];return{maps,wa,wb,win,mvp}}
function odds(a,b,n=500){let w=0,d=0;for(let i=0;i<n;i++){const r=simMatch(a,b);if(r.win===0)w++;else if(r.win<0)d++}return{w:w/n,d:d/n}}
const standings=os=>[...os].sort((a,b)=>b.pts-a.pts||(b.mw-b.ml)-(a.mw-a.ml)||b.mw-a.mw||a.id-b.id);
function pairings(week,orgs){if(week>=8){const t=standings(orgs);return[0,2,4,6].map(i=>[t[i].id,t[i+1].id])}
 const r=[1,2,3,4,5,6,7];for(let i=1;i<week;i++)r.unshift(r.pop());const l=[0,...r];return[0,1,2,3].map(i=>[l[i],l[7-i]])}
const pay=(o,w,why,n,via='league')=>{o.coins+=n;o.log.push({w,why,n,via})};
const RIVALS=[['Glasswing','star'],['Tin Parade','save'],['Nine Lanterns','even'],['Harbor Wolves','risk'],['Static Orchard','even'],['Paper Tigers','save'],['Low Tide','star']];
const newOrg=(id,name,style)=>({id,name,style,coins:START,log:[],roster:Array(7).fill(null),staff:{},fac:{},pts:0,w:0,d:0,l:0,mw:0,ml:0});
function sign(o,p,slot,w){const c=price(o,p);pay(o,w,'Signed '+p.h,-c,'market');o.roster[slot]={...p,paid:c,base:p.form}}
function aiDraft(o,m,must=[]){const k={star:.018,save:.05,even:.032,risk:.03}[o.style]||.032;for(const s in STAFF)o.staff[s]??=pick(Object.keys(STAFF[s].o));
 let best=null,bv=-1e9;const go=(i,l,c)=>{if(l.length===7){if(!has(l,'IGL')||!has(l,'Support')||c>o.coins||must.some(h=>!l.some(p=>p.h===h)))return;const ord=bestOrder(o,l),v=rate(o,ord.slice(0,5))-c*k+R()*3;if(v>bv){bv=v;best=ord}return}if(12-i<7-l.length)return;go(i+1,[...l,m[i]],c+price(o,m[i]));go(i+1,l,c)};go(0,[],0);if(!best)return false;best.forEach((p,i)=>sign(o,p,i,1));return true}
function swapErrors(o,slot,p){const e=[],out=o.roster[slot],next=o.roster.map((q,i)=>i===slot?p:q);if(!out)return['empty slot'];
 if(o.roster.some((q,i)=>i!==slot&&q.h===p.h))e.push('already signed');e.push(...rosterErrors(next));if(price(o,p)-refund(o,out)>o.coins)e.push('not enough coins');return e}
function swap(o,slot,p,w){const out=o.roster[slot];pay(o,w,'Sold '+out.h,refund(o,out),'market');sign(o,p,slot,w)}
function aiWeek(o,m,w){const order={star:['bootcamp','house','lab','media','academy'],save:['bootcamp','media','house','lab','academy'],even:['bootcamp','lab','house','media','academy'],risk:['bootcamp','house','academy','lab','media']}[o.style||'even'];
 const nx=order.find(f=>!o.fac[f]&&!(w>6&&f==='media'));if(nx&&o.coins>=FAC[nx].c){pay(o,w,FAC[nx].n,-FAC[nx].c,'build');o.fac[nx]=1}
 const keep=nx&&w<6?90:0;let b=null,bv=.9,now=rate(o,bestOrder(o).slice(0,5));
 for(const p of m)for(let i=0;i<7;i++){if(o.roster.some(q=>q.h===p.h)||swapErrors(o,i,p).length)continue;const net=price(o,p)-refund(o,o.roster[i]);if(o.coins-net<keep)continue;const l=o.roster.map((q,j)=>j===i?p:q),g=rate(o,bestOrder(o,l).slice(0,5))-now-net*.012;if(g>bv){bv=g;b=[i,p]}}
 if(b)swap(o,b[0],b[1],w);o.roster=bestOrder(o)}
/* Anti-cheat: run before every transfer. Any flag freezes that org's window for the week. */
function flags(o,week){const f=[];
 if(o.coins>START+275*(week-1)||o.coins<0||o.coins!==START+sum(o.log.map(x=>x.n)))f.push('coin balance does not match the ledger');
 if(new Set(o.roster.filter(Boolean).map(p=>p.h)).size<o.roster.filter(Boolean).length)f.push('duplicate pro in the roster');
 if(o.log.some(x=>!['market','league','build'].includes(x.via)))f.push('private trade with another org');return f}
function drift(o,res){o.roster.forEach((p,i)=>{if(i<5){const u=res>0?.25:.08,d=res<0&&o.staff.psych!=='mend'?.25:res<0?0:.08,x=R();if(x<u)p.form=Math.min(10,p.form+1);else if(x<u+d)p.form=Math.max(1,p.form-1)}else if(p.form<p.base&&R()<.5)p.form++})}
function playWeek(S){const w=S.week,out=[];
 for(const[x,y]of S.fixtures){const a=S.orgs[x],b=S.orgs[y],r=simMatch(a,b);out.push({x,y,...r});a.mw+=r.wa;a.ml+=r.wb;b.mw+=r.wb;b.ml+=r.wa;
  if(r.win<0){a.pts++;b.pts++;a.d++;b.d++}else{const W=r.win?b:a,L=r.win?a:b;W.pts+=3;W.w++;L.l++}
  drift(a,r.win<0?0:r.win?-1:1);drift(b,r.win<0?0:r.win?1:-1)}
 standings(S.orgs).forEach((o,i)=>pay(o,w,`Week ${w} income`,Math.round((BASE+PLACE[i])*(o.fac.media?1.1:1))));
 S.results=out;S.phase=w>=WEEKS?'end':'result';return out}
/* Online leagues pass S.seats (one {name,bot} per manager); solo play has only org 0. Computer orgs fill the rest. */
const isBot=o=>o.bot??o.id>0;
function makeOrgs(S){const h=S.seats||[{name:S.name,bot:false}],used=h.map(x=>(x.name||'').toLowerCase()),riv=RIVALS.filter(([n])=>!used.includes(n.toLowerCase()));
 return Array.from({length:8},(_,i)=>{if(h[i]){const o=newOrg(i,h[i].name,'even');o.bot=!!h[i].bot;return o}const[n,s]=riv[(i-h.length)%riv.length];return newOrg(i,n,s)})}
const INT=['What a night in the arena','The crowd is on its feet','Nobody is sitting down for this one'];
function template(r,a,b){const big=r.maps.map((m,i)=>({m,i,g:Math.abs(m.a-m.b)})).sort((x,y)=>x.g-y.g)[0],t=r.maps.find(m=>m.ta||m.tb),W=r.win<0?null:r.win?b:a,wa=Math.max(r.wa,r.wb),wb=Math.min(r.wa,r.wb);
 const one=W?`${pick(INT)} as ${W} take it ${wa}-${wb}, with ${r.mvp} running the server as MVP!`:`Nothing can split them as ${a} and ${b} finish level at ${r.wa}-${r.wb}, with ${r.mvp} taking MVP!`;
 return one+' '+(t?`The turning point came on ${t.name}, where ${t.ta||t.tb} tilted and the map finished ${t.a} to ${t.b}.`:`The turning point was ${big.m.name}, ${big.g<4?'decided by a hair':'blown wide open'} at ${big.m.a} to ${big.m.b}.`)}
function takenNames(S){return S.orgs.flatMap(o=>o.roster.filter(Boolean).map(p=>p.h))}
function nextWeek(S){S.week++;S.market=makeMarket([...takenNames(S),...S.market.map(p=>p.h)],S.pool);S.orgs.filter(isBot).forEach(o=>aiWeek(o,S.market,S.week));S.fixtures=pairings(S.week,S.orgs);S.phase='plan'}
function newSeason(S,first){S.season=first?1:S.season+1;S.week=1;S.phase='plan';S.results=null;const old=S.market?S.market.map(p=>p.h):[];S.market=first?OPENING.map(p=>({...p})):makeMarket(old,S.pool);
 S.orgs=makeOrgs(S);S.orgs.filter(isBot).forEach(o=>aiDraft(o,S.market));S.fixtures=pairings(1,S.orgs);return S}
if(typeof module!=='undefined')module.exports={ROLES,isBot,template,price,refund,swap,pay,drift,START,FAC,STAFF,marketOk,makeMarket,OPENING,newSeason,nextWeek,playWeek,aiDraft,aiWeek,flags,rosterErrors,standings,odds,rate,bestOrder,pairings,swapErrors,sign,sum};
