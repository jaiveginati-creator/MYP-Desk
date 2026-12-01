const ACTIVE_MS = 90_000;
const MAX_PING_GAP_MS = 45_000;
const users = new Map();
const events = [];
const cleanName = (value) => String(value || "Learner").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 22) || "Learner";
const cleanId = (value) => typeof value === "string" && /^[a-zA-Z0-9_-]{8,80}$/.test(value) ? value : null;
const allowedEvents = new Set(["study_page", "study_action"]);
export function pingActivity(body, now = Date.now()) {
  const id = cleanId(body?.id); if (!id) return { ok:false };
  const user = users.get(id) || { id, name:cleanName(body.name), lastSeen:now, lastPing:now, focusedMs:0, pageVisits:0, actions:0 };
  user.name = cleanName(body.name || user.name);
  user.page = String(body.page || "").replace(/[^a-zA-Z0-9 -]/g,"").slice(0,32);
  user.focusedMs += Math.min(MAX_PING_GAP_MS, Math.max(0, now-user.lastPing));
  user.lastPing = now; user.lastSeen = now; users.set(id,user);
  return {ok:true};
}
export function recordActivity(body, now = Date.now()) {
  const id=cleanId(body?.id), kind=body?.kind;
  if(!id || !allowedEvents.has(kind)) return {ok:false};
  const recent=events.find(e=>e.id===id && e.kind===kind && now-e.at<12_000);
  if(recent) return {ok:true,duplicate:true};
  const user=users.get(id)||{id,name:cleanName(body.name),lastSeen:now,lastPing:now,focusedMs:0,pageVisits:0,actions:0};
  user.name=cleanName(body.name||user.name);user.lastSeen=now;users.set(id,user);
  if(kind==="study_page")user.pageVisits++;else user.actions++;
  events.push({id,kind,at:now});
  while(events.length>5000)events.shift();
  return {ok:true};
}
export function getActivitySnapshot(me, now=Date.now()) {
  const week=now-7*24*60*60*1000;
  const totals=new Map();
  for(const e of events)if(e.at>=week){const t=totals.get(e.id)||{points:0,studyPages:0,studyActions:0};if(e.kind==="study_page"){t.points+=2;t.studyPages++;}else{t.points+=5;t.studyActions++;}totals.set(e.id,t);}
  for (const [id, user] of users) if (!totals.has(id)) totals.set(id, {points:0,studyPages:0,studyActions:0});
  const leaderboard=[...totals.entries()].map(([id,t])=>({id,name:users.get(id)?.name||"Learner",...t})).sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name)).slice(0,20);
  const online=[...users.values()].filter(u=>now-u.lastSeen<ACTIVE_MS).sort((a,b)=>b.lastSeen-a.lastSeen).slice(0,60).map(u=>({id:u.id,name:u.name,page:u.page}));
  const mine=leaderboard.find(x=>x.id===me);
  return {onlineCount:online.length,online,leaderboard,me:mine?{...mine,rank:leaderboard.findIndex(x=>x.id===me)+1}:{points:0,rank:null}};
}
