# bantohan-pilot

番頭はん(自律AIによる開発フロー)Phase 1 の試験用リポジトリです。中身は1ページの静的サイト(Cloudflare Workers)と、番頭はんの制御ワークフローです。

**公開リポジトリです。秘密・社外秘・個人情報を Issue、PR、ログに書かないでください。**

## 構成

| 場所 | 内容 |
| --- | --- |
| `src/` | 試験用アプリ。`/` が1ページ、`/__version` が版(CloudflareのバージョンIDとマージSHA)を返す |
| `test/unit/` | 単体テスト(`npm test`) |
| `test/acceptance/` | STGに対する受け入れテスト(`STG_URL=... npm run test:acceptance`)。受け入れ条件ごとに `AC-N` |
| `.github/workflows/` | 番頭はんのワークフロー8本(下表) |
| `.github/bantohan/` | 制御ジョブの判定スクリプト(外部の依存なし)と、その単体テスト(`npm run test:control`) |
| `docs/setup-guide.md` | 管理者が画面で行う準備の手順書 |

守るファイル(`.github/` 以下、`CLAUDE.md`、`wrangler.toml`)を含むPRは、`bantohan-gate` が必ず不合格にします。

## ワークフロー

設計書の8本に、実機検証(V-12)の結果で `bantohan-claude` を加えた9本です。

| ワークフロー | 役割 |
| --- | --- |
| `bantohan-command` | 命令コメント(`/bantohan start・retry・fix・check・release・init`)を検証し、ロックを書き、実装・修正なら `bantohan-claude` を起動する |
| `bantohan-claude` | Claude による実装・修正と、その後のPRの記録。起動するのは `bantohan-control` だけ |
| `test` | PRのHEADを明示して取り出し、成果物 `tested-sha` を記録してから、単体テストを動かす(書き込み権限・秘密なし) |
| `bantohan-review-relay` | 何もしない。レビューの出来事を `bantohan-gate` に渡す起点 |
| `bantohan-gate` | 判定(コミットステータス `bantohan-gate`)、途中で止まったときの復旧(15分ごと)、合格時の無人マージ |
| `bantohan-deploy` | STGを変える唯一のワークフロー。デプロイと、`accepted` へ戻す処理 |
| `bantohan-signoff` | STG確認(Environment `stg-signoff` でShinが承認)→ `bantohan-accept` |
| `bantohan-settle` | STG確認が承認以外で終わったときに、却下・取り消し・時間切れ・OK後の失敗を区別する |
| `bantohan-watchdog` | 見張り役(1時間ごと)。読むだけでSlackに知らせる |

ロックと実行記録は、ブランチ `bantohan-lock` の `lock.json` を積み重ねるコミットの列です(書けるのは `bantohan-control` App だけ)。

## 設計書との差分と、実機で確かめること

- `/bantohan init` を追加した(準備のときに、Shinが置いた初期版を `accepted` として登録するためだけの命令。ロックがまだ無いときだけ動く)
- `tested-sha` と `e2e-result` の中身は成果物の**名前**に入れた(成果物を取り出して展開せずに、APIの文字列だけで照合するため)
- Claude の実行は `bantohan-claude` に分けた(Claude の GitHub 連携が起動した主体の書き込み権限を確かめるため、Triage の Dots のコメントから直接は起動できない。V-12 の実機結果)
- `bantohan-gate` は `pull_request_target` を使わない(GitHubが2026年12月2日から公開リポジトリで既定で禁止したため。PRへのpushは `test` の完了で再判定する)
- Codex のスレッド解決はActionsの起動条件に無いため、15分ごとの判定と `/bantohan check` で拾う
- 見張り役の通知用に Environment `notify` を足した(Slack Webhook とCloudflareの読み取りトークンだけを置く)
- `concurrency.queue: max` は2026年5月の新機能で、手元の検査ツール(actionlint)はまだ知らない。V-38で確かめる
- Claude公式Appのログイン名、Codexのボットのログイン名と「指摘なし」の形、Claude ジョブが作るPRの作成者は、第1段階・V-04で実際の値を確かめてリポジトリ変数に入れる
