/* Online league rules. Pure functions on a league object: no network or database here. */
const crypto=require('crypto'),g=require('../public/engine.js');
const PACE={fast:5*6e4,daily:24*36e5},MAX=8;
const hash=t=>crypto.createHash('sha256').update(String(t)).digest('hex');
const err=m=>{throw Object.assign(new Error(m),{user:true})};
const code=()=>Array.from(crypto.randomBytes(6),b=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b%31]).join('');
const BAD=/fuck|shit|cunt|nigg|fagg|rape|hitler|nazi|porn|bitch|whore|slut/i;
function cleanName(n){n=String(n??'').normalize('NFKC').replace(/[^\p{L}\p{N} .'&-]/gu,'').replace(/\s+/g,' ').trim().slice(0,22);if(n.length<2)err('Your org needs a name of at least 2 letters');if(BAD.test(n.replace(/[^\p{L}]/gu,'')))err('Please pick another org name');return n}
function create(name,pace,open){const L={v:1,code:code(),pace:PACE[pace]?pace:'fast',open:!!open,phase:'lobby',seats:[],level:'mixed',S:null,last:null,reports:[],deadline:null};return{L,token:join(L,name)}}
function join(L,name){if(L.phase!=='lobby')err('That league has already started');if(L.seats.length>=MAX)err('That league is full');name=cleanName(name);
 if(L.seats.some(s=>s.name.toLowerCase()===name.toLowerCase()))err('Another org in this league has that name');const token=crypto.randomBytes(24).toString('base64url');L.seats.push({name,key:hash(token),bot:false,ready:false,missed:0,undo:[],titles:0});return token}
const seatOf=(L,t)=>{const k=hash(t),i=L.seats.findIndex(s=>s.key===k&&!s.bot);return i};
const humans=L=>L.seats.filter(s=>!s.bot);
function freeze(L){L.pub=L.S.orgs.map(o=>JSON.parse(JSON.stringify({roster:o.roster,fac:o.fac,staff:o.staff,coins:o.coins})))}
function season(L,now,first){L.S={...(L.S||{}),level:L.level||'pro',seats:L.seats.map(s=>({name:s.name,bot:s.bot})),pool:[]};g.newSeason(L.S,first);
 /* drafts are blind: in week 1 every org looks empty to the others */
 L.pub=L.S.orgs.map(()=>({roster:Array(7).fill(null),fac:{},staff:{},coins:g.START}));L.phase='plan';open(L,now)}
function open(L,now){L.seats.forEach(s=>{s.ready=false;s.undo=[]});L.deadline=now+PACE[L.pace]}
/* A manager who ran out of time still fields a legal team: the picks they made stay, the computer fills the gaps. */
function autofill(L,i){const S=L.S,o=S.orgs[i];if(g.rosterErrors(o.roster).length){const keep=o.roster.filter(Boolean).map(p=>p.h);o.roster.forEach((p,j)=>{if(p){g.pay(o,1,'Released '+p.h,p.paid,'market');o.roster[j]=null}});
  if(!g.aiDraft(o,S.market,keep)&&!g.aiDraft(o,S.market)){o.fac={};o.log=[];o.coins=g.START;g.aiDraft(o,S.market)}}
 for(const k in g.STAFF)o.staff[k]??=Object.keys(g.STAFF[k].o)[0]}
function advance(L,now){if(L.phase==='lobby')return false;const h=humans(L);if(!h.length)return false;const act=h.filter(s=>s.missed<2),late=L.deadline&&now>=L.deadline,all=h.some(s=>s.ready)&&act.every(s=>s.ready);
 if(L.phase==='end'){if(all||late&&h.some(s=>s.ready)){season(L,now,false);return true}return false}
 if(!all&&!late)return false;const S=L.S;
 L.seats.forEach((s,i)=>{if(!s.bot){s.missed=s.ready?0:s.missed+1;autofill(L,i)}});
 const res=g.playWeek(S);L.last={season:S.season,week:S.week,results:res.map(r=>({...r,text:g.template(r,S.orgs[r.x].name,S.orgs[r.y].name)}))};L.reports.unshift(L.last);L.reports.length=Math.min(L.reports.length,8);
 if(S.phase==='end'){const t=g.standings(S.orgs);L.seats.forEach((s,i)=>{s.place=t.indexOf(S.orgs[i])+1;if(s.place===1)s.titles++;s.ready=false;s.undo=[]});L.phase='end';L.deadline=now+PACE[L.pace];freeze(L)}
 else{g.nextWeek(S);freeze(L);open(L,now)}return true}
function act(L,i,b,now){const st=L.seats[i],S=L.S,o=S&&S.orgs[i],op=b.op;
 if(op==='leave'){if(L.phase==='lobby')L.seats.splice(i,1);else{st.bot=true;st.key='';o.bot=true;if(S.phase==='plan')autofill(L,i)}return}
 if(op==='start'){if(i!==0)err('Only the first manager can start the league');if(L.phase!=='lobby')err('The league has already started');return season(L,now,true)}
 /* the longest-standing manager sets how good the bots are, before a season starts */
 if(op==='level'){if(L.seats.findIndex(s=>!s.bot)!==i)err('Only the league host can change the bots');if(L.phase==='plan')err('Bot skill is set before the season starts');if(!Object.hasOwn(g.LEVELS,b.v))err('Unknown bot skill');L.level=b.v;return}
 if(L.phase==='lobby')err('The league has not started yet');st.missed=0;
 if(op==='ready'){if(b.v&&L.phase==='plan'){const e=g.rosterErrors(o.roster);if(e.length)err('Still to fix: '+e.join(', '));if(!Object.keys(g.STAFF).every(k=>o.staff[k]))err('Hire all three staff first')}st.ready=!!b.v;return}
 if(L.phase!=='plan')err('The season is over');if(b.week!==S.week||b.season!==S.season)err('That week has already been played');
 if(st.ready)err('Unlock your team first');
 const before=JSON.stringify(o),slot=v=>Number.isInteger(v)&&v>=0&&v<7?v:err('Bad slot'),pro=()=>S.market.find(p=>p.h===b.h)||err('That pro is not in this market'),draft=S.week===1;
 const fair=()=>{const f=g.flags(o,S.week);if(f.length)err('Transfers frozen: '+f.join(', '))};
 if(op==='sign'){fair();const p=pro(),j=o.roster.indexOf(null);if(j<0)err('Your roster is full');if(o.roster.some(q=>q&&q.h===p.h))err('Already signed');if(g.price(o,p)>o.coins)err('Not enough coins');g.sign(o,p,j,S.week);if(!o.roster.includes(null))o.roster=g.bestOrder(o)}
 else if(op==='release'){const j=slot(b.a),p=o.roster[j];if(!draft||!p)err('Releases are only possible in the draft');g.pay(o,1,'Released '+p.h,p.paid,'market');o.roster[j]=null}
 else if(op==='swap'){fair();const p=pro(),j=slot(b.a),out=o.roster[j];if(!out)err('Empty slot');if(draft){const next=o.roster.map((q,k)=>k===j?p:q),e=g.rosterErrors(next);if(g.price(o,p)-out.paid>o.coins)e.push('not enough coins');if(e.length)err(e.join(', '));g.pay(o,1,'Released '+out.h,out.paid,'market');g.sign(o,p,j,1)}else{const e=g.swapErrors(o,j,p);if(e.length)err(e.join(', '));g.swap(o,j,p,S.week)}}
 else if(op==='seat'){const x=slot(b.a),y=slot(b.b);[o.roster[x],o.roster[y]]=[o.roster[y],o.roster[x]]}
 else if(op==='best'){if(o.roster.includes(null))err('Fill your roster first');o.roster=g.bestOrder(o)}
 else if(op==='staff'){if(!draft)err('Staff are locked for the season');const k=Object.hasOwn(g.STAFF,b.k)?g.STAFF[b.k]:err('Unknown staff');if(!Object.hasOwn(k.o,b.v))err('Unknown staff');o.staff[b.k]=b.v}
 else if(op==='build'){if(!Object.hasOwn(g.FAC,b.k))err('Unknown facility');const f=g.FAC[b.k];if(o.fac[b.k])err('Already built');if(o.coins<f.c)err('Not enough coins');g.pay(o,S.week,f.n,-f.c,'build');o.fac[b.k]=1}
 else if(op==='undo'){const u=st.undo.pop();if(!u)err('Nothing to undo');S.orgs[i]=JSON.parse(u);return}
 else err('Unknown move');
 st.undo.push(before);st.undo=st.undo.slice(-8)}
/* What one manager may see: everyone else's moves stay hidden until the week is played. */
function view(L,i,now){const seats=L.seats.map(s=>({name:s.name,bot:s.bot,ready:s.ready,away:s.missed>=2,titles:s.titles,place:s.place})),v={code:L.code,pace:L.pace,open:L.open,phase:L.phase,level:L.level||'pro',host:L.seats.findIndex(s=>!s.bot),seat:i,seats,left:L.deadline?Math.max(0,L.deadline-now):null,last:L.last,reports:L.reports,undo:L.seats[i].undo.length};
 if(L.S){const{season,week,phase,market,fixtures}=L.S;v.S={season,week,phase,market,fixtures,results:phase==='end'?L.last.results:null,orgs:L.S.orgs.map((o,j)=>({...o,...(j===i?{}:{...L.pub[j],log:[]}),fair:g.flags(o,week)}))}}return v}
module.exports={PACE,create,join,seatOf,advance,act,view,humans,err};
