// banto-watchdog: 読むだけ。書き込みも起動もしない(復旧は banto-gate が行う)。守るファイル。
"use strict";

const R = require("./rules.cjs");
const IO = require("./io.cjs");

const HOUR = 3600 * 1000;

async function watch({ github, context, core }) {
  const repo = context.repo;
  const cfg = IO.cfgFromEnv();
  const alerts = [];
  const lock = await IO.readLock(github, repo);
  if (!lock) {
    alerts.push("ロック用ブランチが無い(準備の /banto init が未実施)");
  } else {
    const s = lock.state;
    const age = Date.now() - Date.parse(s.at);
    if (s.stage !== "FREE" && Date.now() - Date.parse(s.evidence?.started_at ?? s.at) > 4 * HOUR && age > 4 * HOUR) {
      alerts.push(`ロックが4時間以上 ${s.stage} のまま(${s.run_id})`);
    }
    if (s.stage === "BLOCKED") alerts.push(`${s.run_id} が止まっています: ${s.reason}`);
    if (s.restore_pending && age > 30 * 60 * 1000) alerts.push(`STGを戻す予定が30分以上残っている(${s.restore_pending.reason})`);
    if (s.stage === "PR_OPEN" && s.gate_wait_since && Date.now() - Date.parse(s.gate_wait_since) > 30 * 60 * 1000) {
      alerts.push("banto-gate の待ちが30分を超えた");
    }
    if (s.stage === "DEPLOYED" && s.signoff_run && Date.now() - Date.parse(s.signoff_run.at) > 24 * HOUR) {
      alerts.push(`STG確認待ちが24時間を超えています(${s.jira}、${cfg.stgUrl})`);
    }
    try {
      const { active } = await IO.cfDeployments(cfg);
      if (s.stage === "FREE" && s.accepted && !R.deploysOnly(active, s.accepted.version_id)) {
        alerts.push("ロックは FREE なのに、STGの稼働中が accepted と違う(外からの変更の疑い)");
      }
    } catch (e) {
      alerts.push(`Cloudflareの状態を読めない: ${e.message}`);
    }
  }
  try {
    const why = await IO.verifyRules(github, repo, cfg, process.env.BANTO_APP_ID);
    if (why.length) alerts.push(`mainのルールが設計と違う: ${why.join(" / ")}`);
  } catch (e) {
    alerts.push(`ルールを読めない: ${e.message}`);
  }
  if (cfg.paused) alerts.push("BANTO_PAUSED が true(番頭はんは停止中)");
  // Dots の最後の /banto check
  const issues = await github.rest.issues.listForRepo({ ...repo, labels: "banto-control", state: "open", per_page: 5 });
  const ctl = issues.data.find((i) => !i.pull_request);
  if (ctl) {
    const comments = await github.paginate(github.rest.issues.listComments, { ...repo, issue_number: ctl.number, since: new Date(Date.now() - 2 * HOUR).toISOString(), per_page: 100 });
    if (!comments.some((c) => c.user?.login === cfg.dotsLogin && c.body.trim() === "/banto check")) alerts.push("Dotsの /banto check が2時間以上ありません");
  } else {
    alerts.push("制御用Issue(ラベル banto-control)が無い");
  }
  const hourJst = (new Date().getUTCHours() + 9) % 24;
  if (alerts.length) await IO.notify(cfg, `見張り役の報告:\n- ${alerts.join("\n- ")}`);
  else if (hourJst === 8 && context.eventName === "schedule") await IO.notify(cfg, "見張り役: 異常なし");
  core.setOutput("alerts", String(alerts.length));
  core.summary.addHeading("番頭はん 見張り役").addList(alerts.length ? alerts : ["異常なし"]);
  await core.summary.write();
}

module.exports = { watch };
