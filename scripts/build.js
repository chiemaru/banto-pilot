// 使い方: node scripts/build.js <40桁のマージSHA>
// src/build-info.js にSHAを書き込み、dist/ に送るファイルをそろえる。秘密は使わない。
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

const sha = process.argv[2] ?? "";
if (!/^[0-9a-f]{40}$/.test(sha)) {
  console.error("マージSHA(40桁の16進数)を指定してください");
  process.exit(1);
}
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
cpSync("src", "dist/src", { recursive: true });
cpSync("wrangler.toml", "dist/wrangler.toml");
writeFileSync("dist/src/build-info.js", `export const MERGE_SHA = "${sha}";\n`);
console.log(`built dist/ for ${sha}`);
