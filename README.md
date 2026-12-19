# bantohan-pilot

番頭はん(自律AIによる開発フロー)Phase 1 の試験用リポジトリです。中身は1ページの静的サイト(Cloudflare Workers)と、番頭はんの制御ワークフローです。

**公開リポジトリです。秘密・社外秘・個人情報を Issue、PR、ログに書かないでください。**

## 構成

| 場所 | 内容 |
| --- | --- |
| `src/` | 試験用アプリ。`/` が1ページ、`/__version` が版(CloudflareのバージョンIDとマージSHA)を返す |
| `test/unit/` | 単体テスト(`npm test`) |
| `test/acceptance/` | STGに対する受け入れテスト(`STG_URL=... npm run test:acceptance`)。受け入れ条件ごとに `AC-N` |
| `.github/workflows/` | 番頭はんのワークフロー10本(下表) |
| `.github/bantohan/` | 制御ジョブの判定スクリプト(外部の依存なし)と、その単体テスト(`npm run test:control`) |
| `docs/setup-guide.md` | 管理者が画面で行う準備の手順書 |

守るファイル(`.github/` 以下、`CLAUDE.md`、`wrangler.toml`)を含むPRは、`bantohan-gate` が必ず不合格にします。

## ワークフロー

設計書の8本に、実機検証の結果で `bantohan-claude`(V-12)と `bantohan-codex-request`(V-04)を加えた10本です。

| ワークフロー | 役割 |
| --- | --- |
| `bantohan-command` | 命令コメント(`/bantohan start・retry・fix・check・release・init・pause・resume`)を検証し、ロックを書き、実装・修正なら `bantohan-claude` を起動する |
| `bantohan-claude` | Claude による実装・修正と、その後のPRの記録。起動するのは `bantohan-control` だけ |
| `test` | PRのHEADを明示して取り出し、成果物 `tested-sha` を記録してから、単体テストを動かす(書き込み権限・秘密なし) |
| `bantohan-review-relay` | 何もしない。レビューの出来事と Codex の要約コメントの書き換えを `bantohan-gate` に渡す起点 |
| `bantohan-codex-request` | Codex に `@codex review` を頼む(HEADごとに1回。Codex とつないだ Dots のアカウントで書く)。起動するのは `bantohan-gate` だけ |
| `bantohan-gate` | 判定(コミットステータス `bantohan-gate`)、途中で止まったときの復旧(15分ごと)、合格時の無人マージ。mainより遅れていれば(Codex の指摘が重なっていても)先にmainを取り込む。落ちた理由が Codex の指摘だけなら Claude の修正を起動する(HEADごとに1回、2回まで) |
| `bantohan-deploy` | STGを変える唯一のワークフロー。デプロイと、`accepted` へ戻す処理 |
| `bantohan-signoff` | STG確認(Environment `stg-signoff` でShinが承認)→ `bantohan-accept` |
| `bantohan-settle` | STG確認が承認以外で終わったときに、却下・取り消し・時間切れ・OK後の失敗を区別する |
| `bantohan-watchdog` | 見張り役(1時間ごと)。読むだけでSlackに知らせる |
| `bantohan-pause` | 番頭はんを止める(`BANTOHAN_PAUSED=true`)。`/bantohan pause [理由]`(Dots・Shin)から起動。止める方向は安全なので承認なし |
| `bantohan-resume` | 番頭はんを再開する(`BANTOHAN_PAUSED=false`)。`/bantohan resume` から起動し、Environment `protected-merge` で Shin が承認したときだけ動く。ルールセットが有効でなければ再開しない |

ロックと実行記録は、ブランチ `bantohan-lock` の `lock.json` を積み重ねるコミットの列です(書けるのは `bantohan-control` App だけ)。run ごとの Issue(ラベル `bantohan-run`)は、OK・却下・release で run が終わると閉じます。終わったチケットの `/bantohan start` は、Jira で完了になっているか、前回の実行記録が閉じた後に `ai-ready` が付け直されていなければ断ります(Jira の状態合わせの取りこぼしで再び始めないため)。

止まった実行(BLOCKED)は、次の条件をすべて確かめられたときだけ `bantohan-gate` が自動で終了し、ロックを外します(`reason: auto-release`、`release_why` に止まった理由)。条件は、成否不明などでないこと、BANTOHAN_PAUSED が false、戻す予定が無いこと、止まってから10分たち、実装・デプロイ・承認・照合の実行が動いておらず最後のデプロイの実行から10分たっていること、STG が確認済みの版だけを配信していると Cloudflare で確かめられること、の6つです。成否不明のときは今までどおり Shin の `/bantohan release` を待ちます。main に STG で確認していない変更が残るときは Slack で知らせます。

## 設計書との差分と、実機で確かめること

- `/bantohan init` を追加した(準備のときに、Shinが置いた初期版を `accepted` として登録するためだけの命令。ロックがまだ無いときだけ動く)
- `tested-sha` と `e2e-result` の中身は成果物の**名前**に入れた(成果物を取り出して展開せずに、APIの文字列だけで照合するため)
- Claude の実行は `bantohan-claude` に分けた(Claude の GitHub 連携が起動した主体の書き込み権限を確かめるため、Triage の Dots のコメントから直接は起動できない。V-12 の実機結果)
- `bantohan-gate` は `pull_request_target` を使わない(GitHubが2026年12月2日から公開リポジトリで既定で禁止したため。PRへのpushは `test` の完了で再判定する)
- Codex は Claude(claude[bot])のPRを自動ではレビューせず、Codex アカウントとつないでいないアカウントの `@codex review` も断る。そのため、Codex とつないだ Dots のアカウントのトークンを Environment `codex-request` に置き、`bantohan-gate` がHEADごとに1回だけ頼む(V-04 の実機結果)
- Codex は指摘なしのとき APPROVED のレビューを出さず、要約コメントの隠し欄 `codex-review-state`(HEADのSHA、completed、未解決の指摘なし)と 👍 で知らせる。判定はこの隠し欄も読む
- Codex のスレッド解決はActionsの起動条件に無いため、15分ごとの判定と `/bantohan check` で拾う
- 見張り役の通知用に Environment `notify` を足した(Slack Webhook とCloudflareの読み取りトークンだけを置く)
- `concurrency.queue: max` は2026年5月の新機能で、手元の検査ツール(actionlint)はまだ知らない。V-38で確かめる
- Claude公式Appのログイン名、Codexのボットのログイン名と「指摘なし」の形、Claude ジョブが作るPRの作成者は、第1段階・V-04で実際の値を確かめてリポジトリ変数に入れる

## Dots のルール

Dots(司令塔)のルール本文は守るファイル `.github/bantohan/dots-rules.md` に置きます。Dots の設定画面には「毎回このファイルを読んで従う」の1行だけを書くので、ルールの変更は守るファイルのPR(Shin の承認1回)だけで入ります。

## 定期実行の止まり

GitHub は60日動きのないリポジトリの定期実行を止めます(disabled_inactivity)。`/bantohan check`(Dots が毎時書く)のたびに `bantohan-command` が番頭はんのワークフローを調べ、止められていれば API で有効に戻して Slack に知らせます(コミット不要。人が手で止めたものには触りません)。

## Jira の状態合わせ

`bantohan-gate` の `jira` ジョブが、ロックの段階を Jira の状態・ラベル・コメントに書きます(表は `.github/bantohan/dots-rules.md` の「Jira の合わせ方」と同じ)。段階ごとに印 `[番頭はん] <run ID> <段階>` のコメントを最後に書き、同じ印があれば何もしません(人が後から Jira を直しても上書きしない)。変数 `BANTOHAN_JIRA_WRITE` が `true` のときだけ動きます。Environment `control` の `JIRA_EMAIL`・`JIRA_API_TOKEN` を番頭はん用アカウント(executor@)の書き込みできるトークンに替えてから有効にします。Dots の見回りは予備として残ります(同じ印があれば合わせ済み)。
