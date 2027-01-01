let q,ready;
function query(t,p){if(!q){if(global.__orgq)q=global.__orgq;else{const url=process.env.DATABASE_URL||process.env.POSTGRES_URL;if(!url)throw Object.assign(new Error('Online leagues are not switched on yet'),{user:true,status:503});
 const{Pool}=require('pg'),pool=new Pool({connectionString:url,max:2,idleTimeoutMillis:10000,connectionTimeoutMillis:8000});pool.on('error',()=>{});q=(t,p)=>pool.query(t,p)}}return q(t,p)}
const init=()=>ready??=query(`create table if not exists org_dynasty_leagues(code text primary key,rev int not null default 1,data jsonb not null,due bigint,lobby boolean not null default false,updated timestamptz not null default now())`).catch(e=>{ready=null;throw e});
const lobby=L=>L.open&&L.phase==='lobby'&&L.seats.length>0&&L.seats.length<8;
module.exports={
 async poll(code,rev,now){await init();const r=await query('select rev,data from org_dynasty_leagues where code=$1 and (rev<>$2 or due<=$3)',[code,rev,now]);return r.rows[0]},
 async get(code){await init();return(await query('select rev,data from org_dynasty_leagues where code=$1',[code])).rows[0]},
 async add(L){await init();await query(`delete from org_dynasty_leagues where updated<now()-interval '45 days' or (data->>'phase'='lobby' and updated<now()-interval '3 days')`);await query('insert into org_dynasty_leagues(code,data,due,lobby) values($1,$2,$3,$4)',[L.code,JSON.stringify(L),L.deadline,lobby(L)])},
 async put(L,rev){return(await query('update org_dynasty_leagues set data=$1,due=$2,lobby=$3,rev=rev+1,updated=now() where code=$4 and rev=$5',[JSON.stringify(L),L.deadline,lobby(L),L.code,rev])).rowCount===1},
 async drop(code,rev){return(await query('delete from org_dynasty_leagues where code=$1 and rev=$2',[code,rev])).rowCount===1},
 async lobbies(){await init();return(await query(`select data->>'code' code,data->>'pace' pace,data->'seats'->0->>'name' host,jsonb_array_length(data->'seats') n from org_dynasty_leagues where lobby and updated>now()-interval '6 hours' order by updated desc limit 20`)).rows}};
