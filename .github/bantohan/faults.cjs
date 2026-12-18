// 試験用の仕掛け(段階1の宿題 B: 外から狙って起こせない瞬間を実機で起こす)。守るファイル。
// test-faults.json に書いたチケットでだけ動く。一覧の変更は bantohan-protected-merge(Shin の承認1回)を通す。
// 一覧に無いチケット、一覧が無い・空のときは何もしない(本運用の動きは変わらない)。
"use strict";

const fs = require("node:fs");
const path = require("node:path");

// 仕掛けを入れられる場所。ここに無い名前は使えない
const POINTS = {
  "merge-before": "gate の merge で、ルールセットと再判定を確かめる前(delay で外から割り込む時間を作る)",
  "merge-after": "gate の merge で、PR をマージした直後・ロックを MERGED にする前",
  "deploy-start": "bantohan-deploy で、ロックを DEPLOYING にした直後・STG に書き込む前",
  "deploy-record": "bantohan-deploy で、STG に書き込んだ後・deployed を記録する前",
  "gate-wait": "gate の判定の待ち時間の上限(分)",
};
const MAX_DELAY_SEC = 600;

function jiraOf(runId) {
  const m = /^([A-Z][A-Z0-9]+-\d+)-r\d+$/.exec(String(runId ?? ""));
  return m ? m[1] : null;
}

// 一覧の形を確かめる。おかしな項目は使わない(理由を返す)
function validate(list) {
  const ok = [];
  const bad = [];
  for (const f of Array.isArray(list?.faults) ? list.faults : []) {
    const why = [];
    if (!/^[A-Z][A-Z0-9]+-\d+$/.test(String(f?.jira ?? ""))) why.push("jira の書式");
    if (!POINTS[f?.at]) why.push(`場所 ${f?.at} は無い`);
    if (f?.at === "gate-wait") {
      if (!(Number.isInteger(f.minutes) && f.minutes >= 1 && f.minutes <= 60)) why.push("minutes は1〜60");
    } else if (f?.do === "delay") {
      if (!(Number.isInteger(f.seconds) && f.seconds >= 1 && f.seconds <= MAX_DELAY_SEC)) why.push(`seconds は1〜${MAX_DELAY_SEC}`);
    } else if (f?.do !== "crash") why.push("do は crash か delay");
    (why.length ? bad : ok).push(why.length ? `${JSON.stringify(f)}: ${why.join("、")}` : f);
  }
  return { ok, bad };
}

function load(dir = __dirname) {
  try {
    return validate(JSON.parse(fs.readFileSync(path.join(dir, "test-faults.json"), "utf8")));
  } catch (e) {
    if (e.code === "ENOENT") return { ok: [], bad: [] };
    return { ok: [], bad: [`test-faults.json が読めない: ${e.message}`] };
  }
}

function find(list, runId, at) {
  const key = jiraOf(runId);
  if (!key) return null;
  return list.find((f) => f.jira === key && f.at === at && (!f.run || f.run === runId)) ?? null;
}

// 場所 at に仕掛けがあれば起こす。crash は例外、delay は待つ
async function inject(runId, at, { list = load().ok, log = console.log, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const f = find(list, runId, at);
  if (!f) return null;
  if (f.do === "delay") {
    log(`試験用の仕掛け: ${runId} ${at} で ${f.seconds} 秒待ちます`);
    await sleep(f.seconds * 1000);
    return f;
  }
  log(`試験用の仕掛け: ${runId} ${at} でわざと止めます`);
  throw new Error(`試験用の仕掛け: ${at} でわざと止めました(${runId})`);
}

function gateWaitMinutes(runId, normal, list = load().ok) {
  const f = find(list, runId, "gate-wait");
  return f ? f.minutes : normal;
}

module.exports = { POINTS, MAX_DELAY_SEC, jiraOf, validate, load, find, inject, gateWaitMinutes };
