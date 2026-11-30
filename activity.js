(() => {
  "use strict";
  const API = (window.PARLER_AI_API_URL || "").replace(/\/api\/ai\/?$/, "/api/activity");
  const STORE = "mypdesk.activity.v1";
  const read = () => { try { return JSON.parse(localStorage.getItem(STORE) || "{}"); } catch { return {}; } };
  let profile = read();
  if (!profile.id) {
    profile.id = (crypto.randomUUID ? crypto.randomUUID() : "u-" + Math.random().toString(36).slice(2) + Date.now().toString(36));
    profile.name = "Learner " + Math.floor(1000 + Math.random() * 9000);
    try { localStorage.setItem(STORE, JSON.stringify(profile)); } catch {}
  }
  const safeName = (v) => String(v || "").trim().replace(/[<>\u0000-\u001f]/g, "").slice(0, 22) || "Learner";
  const post = async (route, payload) => {
    if (!API) return null;
    try { const r = await fetch(API + route, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload), keepalive:true }); return r.ok ? r.json() : null; } catch { return null; }
  };
  let lastPing = Date.now(), lastPage = "", pageStart = Date.now(), busy = false;
  const ping = () => {
    if (busy || document.visibilityState !== "visible") return;
    busy = true;
    post("/ping", {id:profile.id,name:safeName(profile.name),page:lastPage,clientTime:Date.now()}).finally(()=>busy=false);
  };
  const event = (kind) => post("/event", {id:profile.id,name:safeName(profile.name),kind});
  const trackPage = (page) => {
    if (!page || page === lastPage) return;
    lastPage = page; pageStart = Date.now();
    if (["home","subjects","activity","notes"].includes(page)) return;
    event("study_page");
    ping();
  };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") ping(); });
  window.addEventListener("focus", ping);
  setInterval(ping, 25000);
  document.addEventListener("click", (e) => {
    const pageLink = e.target.closest("[data-page]");
    if (pageLink && pageLink.dataset.page) trackPage(pageLink.dataset.page);
    const button = e.target.closest("button");
    if (button && /quiz|practice|assessment|submit|check answer|flashcard|mark known|next question|generate/i.test(button.textContent || "")) event("study_action");
  }, true);

  const nav = document.getElementById("navigation"), content = document.getElementById("pageContent"), crumb = document.getElementById("crumb");
  if (!nav || !content) return;
  const css = document.createElement("style");
  css.textContent = `
  .activity-shell{max-width:1280px;margin:auto}.activity-head{display:flex;justify-content:space-between;align-items:flex-end;gap:18px;flex-wrap:wrap}.activity-title{font:clamp(38px,5vw,62px)/1 var(--serif,Georgia);letter-spacing:-.06em;margin:10px 0}.activity-sub{color:#aaa08d;font-size:12px;line-height:1.7;max-width:620px}.activity-tools{display:flex;gap:8px;flex-wrap:wrap}.activity-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:28px 0}.activity-stat,.activity-panel{border:1px solid #e6c87a25;background:linear-gradient(145deg,#171610,#101115);border-radius:14px;padding:18px}.activity-stat span{font-size:9px;letter-spacing:.17em;color:#9d967f;text-transform:uppercase}.activity-stat strong{display:block;font:34px var(--serif,Georgia);color:#f1dfaa;margin-top:10px}.activity-columns{display:grid;grid-template-columns:1.2fr .8fr;gap:14px}.activity-panel h2{font:24px var(--serif,Georgia);margin:0 0 7px}.activity-panel p{font-size:11px;color:#a5a092;line-height:1.65;margin:0 0 16px}.activity-row{display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:11px;padding:13px 0;border-top:1px solid #ffffff10}.activity-rank{width:30px;height:30px;border:1px solid #e6c87a30;border-radius:9px;display:grid;place-items:center;color:#e6c87a;font-size:11px}.activity-person strong{font-size:12px;display:block}.activity-person small{font-size:10px;color:#888;margin-top:4px;display:block}.activity-points{font-size:11px;color:#e6c87a;white-space:nowrap}.activity-status{font-size:10px;color:#9d967f;margin:12px 0}.activity-empty{padding:18px 0;color:#8b877c;font-size:11px}.activity-input{width:min(240px,100%);padding:10px;border-radius:8px;background:#0d0e11;border:1px solid #484333;color:#eee;font-size:12px}.activity-notice{font-size:10px;color:#858070;line-height:1.7;margin-top:16px}.activity-me{border-color:#e6c87a65;background:#211d12}.activity-me .activity-rank{background:#e6c87a;color:#17130b}.activity-refresh{border:1px solid #5a5035;background:#19160f;color:#e6c87a;border-radius:9px;padding:10px 13px;font-size:11px;cursor:pointer}.activity-refresh:hover{background:#292316}@media(max-width:720px){.activity-stats{grid-template-columns:1fr 1fr}.activity-columns{grid-template-columns:1fr}.activity-stat:last-child{grid-column:1/-1}}`;
  document.head.appendChild(css);
  const render = async () => {
    content.innerHTML = `<div class="activity-shell"><div class="activity-head"><div><div class="eyebrow">MYP DESK · COMMUNITY</div><h1 class="activity-title">Activity</h1><p class="activity-sub">See who's studying right now and celebrate consistent learning. Rankings reward study sessions and practice actions—not idle time.</p></div><div class="activity-tools"><input class="activity-input" id="activityName" maxlength="22" aria-label="Display name" placeholder="Your display name"><button class="activity-refresh" id="activitySave">Save name</button><button class="activity-refresh" id="activityRefresh">Refresh ↻</button></div></div><div class="activity-stats"><div class="activity-stat"><span>Online now</span><strong id="activityOnline">—</strong></div><div class="activity-stat"><span>Your weekly points</span><strong id="activityMyPoints">—</strong></div><div class="activity-stat"><span>Your rank</span><strong id="activityMyRank">—</strong></div></div><div class="activity-columns"><section class="activity-panel"><h2>Weekly leaderboard</h2><p>Study page visits and practice actions this week.</p><div id="activityBoard" class="activity-empty">Loading activity…</div></section><section class="activity-panel"><h2>Who's here</h2><p>People active in MYP Desk during the last minute.</p><div id="activityOnlineList" class="activity-empty">Checking who's online…</div><div class="activity-notice">Names are display nicknames. No email, school ID, or exact location is shown. Presence and leaderboard data are currently held in the running server's memory and can reset when it restarts.</div></section></div></div>`;
    document.getElementById("activityName").value = profile.name;
    document.getElementById("activitySave").onclick = () => { profile.name = safeName(document.getElementById("activityName").value); try{localStorage.setItem(STORE,JSON.stringify(profile));}catch{} ping(); load(); };
    document.getElementById("activityRefresh").onclick = load;
    await load();
  };
  const load = async () => {
    const box = document.getElementById("activityBoard"); if(!box) return;
    ping();
    try {
      const r = await fetch(API + "/leaderboard?me=" + encodeURIComponent(profile.id), {cache:"no-store"});
      if(!r.ok) throw new Error("offline");
      const data = await r.json();
      document.getElementById("activityOnline").textContent = data.onlineCount ?? 0;
      document.getElementById("activityMyPoints").textContent = data.me?.points ?? 0;
      document.getElementById("activityMyRank").textContent = data.me?.rank ? "#" + data.me.rank : "—";
      const rows = (data.leaderboard || []).map((u,i)=>`<div class="activity-row ${u.id===profile.id?"activity-me":""}"><span class="activity-rank">${i+1}</span><span class="activity-person"><strong>${escapeHtml(u.name)}</strong><small>${u.studyActions} practice actions · ${u.studyPages} study visits</small></span><span class="activity-points">${u.points} pts</span></div>`).join("");
      box.innerHTML = rows || '<div class="activity-empty">No study activity yet. Start a lesson or practice activity to appear here.</div>';
      const online = (data.online || []).map(u=>`<div class="activity-row"><span class="activity-rank">●</span><span class="activity-person"><strong>${escapeHtml(u.name)}</strong><small>${u.page ? escapeHtml(u.page) : "Studying"}</small></span><span class="activity-points">online</span></div>`).join("");
      document.getElementById("activityOnlineList").innerHTML = online || '<div class="activity-empty">No one online yet—be the first.</div>';
    } catch {
      box.textContent = "Activity service is not connected yet. Once the backend is deployed, online presence and shared rankings will appear here.";
      document.getElementById("activityOnlineList").textContent = "Waiting for activity service.";
    }
  };
  const escapeHtml = (v) => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  nav.addEventListener("click", (e) => {
    const link=e.target.closest('[data-page="activity"]'); if(!link)return;
    e.preventDefault(); e.stopImmediatePropagation();
    nav.querySelectorAll(".nav-link").forEach(x=>x.classList.toggle("active",x===link));
    if(crumb) crumb.textContent="Activity";
    document.getElementById("sidebar")?.classList.remove("open");
    trackPage("activity"); render();
  }, true);
  ping();
})();