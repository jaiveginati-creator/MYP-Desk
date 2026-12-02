const ACTIVE_MS = 90_000;
const MAX_PING_GAP_MS = 45_000;
const users = new Map();
const events = [];
const cleanName = value => String(value||"Learner").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,22)||"Learner";
const cleanId = value => typeof value==="string"&&/^[a-zA-Z0-9_-]{8,80}$/.test(value)?value:null;
const allowedEvents=new Set(["study_page","study_action","lesson_complete","exercise_submit"]);
const cleanLabel=(value,max=48)=>String(value||"").replace(/[^a-zA-Z0-9 \-_:/.]/g,"").trim().slice(0,max);
export function pingActivity(body,now=Date.now()){
 const id=cleanId(body?.id);if(!id)return{ok:false};
 const user=users.get(id)||{id,name:cleanName(body.name),lastSeen:now,lastPing:now,focusedMs:0,pageVisits:0,actions:0};
 user.name=cleanName(body.name||user.name);user.page=cleanLabel(body.page,32)||"MYP Desk";
 user.focusedMs+=Math.min(MAX_PING_GAP_MS,Math.max(0,now-user.lastPing));user.lastPing=now;user.lastSeen=now;users.set(id,user);return{ok:true};
}
export function recordActivity(body,now=Date.now()){
 const id=cleanId(body?.id),kind=body?.kind,label=cleanLabel(body?.label);
 if(!id||!allowedEvents.has(kind))return{ok:false};
 if(events.find(e=>e.id===id&&e.kind===kind&&e.label===label&&now-e.at<2500))return{ok:true,duplicate:true};
 const user=users.get(id)||{id,name:cleanName(body.name),lastSeen:now,lastPing:now,focusedMs:0,pageVisits:0,actions:0,page:"MYP Desk"};
 user.name=cleanName(body.name||user.name);user.lastSeen=now;users.set(id,user);
 if(kind==="study_page")user.pageVisits++;else user.actions++;
 events.push({id,name:user.name,kind,label:label||({study_page:"Opened a study section",study_action:"Practised",lesson_complete:"Completed a lesson",exercise_submit:"Submitted practice"}[kind]),at:now});
 while(events.length>5000)events.shift();return{ok:true};
}
export function getActivitySnapshot(me,now=Date.now()){
 const week=now-7*24*60*60*1000,totals=new Map();
 for(const e of events)if(e.at>=week){const t=totals.get(e.id)||{points:0,studyPages:0,studyActions:0};if(e.kind==="study_page"){t.points+=2;t.studyPages++;}else{t.points+=5;t.studyActions++;}totals.set(e.id,t);}
 for(const [id]of users)if(!totals.has(id))totals.set(id,{points:0,studyPages:0,studyActions:0});
 const leaderboard=[...totals.entries()].map(([id,t])=>({id,name:users.get(id)?.name||"Learner",...t})).sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name)).slice(0,20);
 const online=[...users.values()].filter(u=>now-u.lastSeen<ACTIVE_MS).sort((a,b)=>b.lastSeen-a.lastSeen).slice(0,60).map(u=>({id:u.id,name:u.name,page:u.page,lastSeen:u.lastSeen}));
 const mine=leaderboard.find(x=>x.id===me);
 return{onlineCount:online.length,online,leaderboard,me:mine?{...mine,rank:leaderboard.findIndex(x=>x.id===me)+1}:{points:0,rank:null}};
}
export function getDevActivity(now=Date.now()){
 return{online:[...users.values()].filter(u=>now-u.lastSeen<ACTIVE_MS).sort((a,b)=>b.lastSeen-a.lastSeen).map(u=>({name:u.name,page:u.page,lastSeen:u.lastSeen})),recent:events.slice(-150).reverse().map(e=>({name:users.get(e.id)?.name||e.name||"Learner",kind:e.kind,label:e.label,at:e.at})),totals:{knownLearners:users.size,eventsStored:events.length}};
}
