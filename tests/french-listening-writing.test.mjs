import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("French listening and writing tabs are present in both proficiency workspaces", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  for (const skill of ["listening", "writing"]) {
    assert.match(html, new RegExp('data-french-skill-tab="' + skill + '"'));
    assert.match(html, new RegExp('data-skill-panel="' + skill + '"'));
  }
  assert.match(html, /data-generate-french-listening/);
  assert.match(html, /data-submit-french-listening/);
  assert.match(html, /data-generate-french-writing/);
  assert.match(html, /data-submit-french-writing/);
  assert.match(html, /SpeechSynthesisUtterance\(exercise\.passage\)/);
});

test("French listening and writing use dedicated Groq AI actions", async () => {
  const api = await readFile(new URL("../api/ai.js", import.meta.url), "utf8");
  for (const action of ["french_listening", "french_listening_mark", "french_writing_prompt", "french_writing_mark"]) {
    assert.ok(api.includes(action), "missing AI action " + action);
  }
  assert.match(api, /exactly FOUR multiple-choice questions/);
  assert.match(api, /exactly TWO short-answer questions/);
  assert.match(api, /formative feedback on this original French paragraph/);
  assert.match(api, /four multiple-choice and two short-answer questions/);
  assert.match(api, /else if \(!\["french_listening", "french_listening_mark", "french_writing_prompt", "french_writing_mark"/, "dedicated AI prompts must not fall through to generic note actions");
});
