const R=require('./_rules.js'),db=require('./_store.js');
const hits=new Map();
function limit(ip,max,win){const now=Date.now(),k=ip+max,a=(hits.get(k)||[]).filter(t=>now-t<win);if(a.length>=max)throw Object.assign(new Error('Slow down a little and try again'),{user:true,status:429});a.push(now);hits.set(k,a);if(hits.size>5000)hits.clear()}
async function run(b,ip){
 const now=Date.now();
 if(b.op==='list')return{leagues:await db.lobbies()};
 if(b.op==='create'){limit(ip,8,36e5);const{L,token}=R.create(b.name,b.pace,b.open);await db.add(L);return{token,rev:1,view:R.view(L,0,now)}}
 const code=String(b.code||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);if(code.length!==6)R.err('League codes have 6 characters');
 if(b.op==='poll'){const row=await db.poll(code,Number(b.rev)||0,now);if(!row&&b.rev)return{same:true}}
 if(b.op==='join')limit(ip,20,6e5);
 for(let n=0;n<8;n++){
  const row=await db.get(code);if(!row)throw Object.assign(new Error('No league has that code'),{user:true,status:404});
  const L=row.data;let token,i,dirty=false;
  if(b.op==='join'){token=R.join(L,b.name);i=L.seats.length-1;dirty=true}
  else{i=R.seatOf(L,b.token);if(i<0)throw Object.assign(new Error('You are not in that league any more'),{user:true,status:403});
   if(R.advance(L,now)){if(await db.put(L,row.rev)&&b.op==='poll')return{rev:row.rev+1,view:R.view(L,i,now)};continue}
   if(b.op!=='poll'){R.act(L,i,b,now);dirty=true;if(b.op==='leave'&&!R.humans(L).length){if(await db.drop(code,row.rev))return{left:true};continue}R.advance(L,now)}}
  if(!dirty)return{rev:row.rev,view:R.view(L,i,now)};
  if(await db.put(L,row.rev))return b.op==='leave'?{left:true}:{token,rev:row.rev+1,view:R.view(L,i,now)};
  await new Promise(r=>setTimeout(r,20+Math.random()*80*n))}
 throw Object.assign(new Error('The league is busy, try again'),{user:true,status:409})}
module.exports=async(req,res)=>{res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'POST only'});
 try{const b=req.body&&typeof req.body==='object'?req.body:{};const ip=String(req.headers['x-real-ip']||'x');limit(ip,240,6e4);res.status(200).json(await run(b,ip))}
 catch(e){if(!e.user)console.error(e);res.status(e.status||(e.user?400:500)).json({error:e.user?e.message:'The league server had a problem, try again'})}};
