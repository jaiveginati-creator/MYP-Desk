import test from "node:test";
import assert from "node:assert/strict";
import { pingActivity, recordActivity, getActivitySnapshot } from "../api/activity.js";
test("presence is tracked without exposing a user's private data",()=>{const id="test-user-0001";pingActivity({id,name:"Jai",page:"French"},100000);const s=getActivitySnapshot(id,100001);assert.equal(s.onlineCount,1);assert.equal(s.online[0].name,"Jai");assert.equal(s.online[0].page,"French");});
test("weekly leaderboard rewards learning events and ranks points",()=>{const a="learner-00001",b="learner-00002";recordActivity({id:a,name:"Alpha",kind:"study_page"},200000);recordActivity({id:b,name:"Beta",kind:"study_action"},200001);const s=getActivitySnapshot(a,200002);assert.equal(s.leaderboard[0].name,"Beta");assert.equal(s.leaderboard[0].points,5);assert.equal(s.me.points,2);assert.equal(s.me.rank,2);});
test("invalid ids and event types are rejected",()=>{assert.equal(pingActivity({id:"bad",name:"x"}).ok,false);assert.equal(recordActivity({id:"learner-00003",kind:"untrusted"}).ok,false);});

test("a newly named visitor appears on the leaderboard before earning points",()=>{const id="new-visitor-0001";pingActivity({id,name:"First Visit",page:"Home"},300000);const s=getActivitySnapshot(id,300001);assert.equal(s.leaderboard.some(u=>u.id===id&&u.name==="First Visit"&&u.points===0),true);assert.equal(s.me.points,0);assert.ok(s.me.rank);});
test("renaming a visitor updates the leaderboard display name",()=>{const id="rename-user-001";pingActivity({id,name:"Old Name"},400000);pingActivity({id,name:"New Name"},400001);const s=getActivitySnapshot(id,400002);assert.equal(s.leaderboard.find(u=>u.id===id).name,"New Name");});
