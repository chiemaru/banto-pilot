# 準備の手順書(管理者向け)

番頭はん Phase 1 の試験を始めるために、管理者(Shin)が画面で行う作業をまとめたものです。上から順に進めてください。所要時間の目安は全体で1〜2時間です。

- 秘密の値(秘密鍵、トークン、Webhook のURL)は、**このリポジトリのファイル、Issue、PR、チャットに貼らない**でください。貼る場所は GitHub の Environment の Secrets だけです。
- 「メモ」と書いた値は、あとの手順で使います。秘密でない値(IDなど)はメモ帳に控えてください。
- 第1段階(制御の検証)では、Dots と Jira はまだ使いません。Dots・Jira・Codex の設定は「第2段階の前に」の章にまとめています。

## 1. リポジトリの Actions 設定

`Settings` → `Actions` → `General` を開きます。

1. **Workflow permissions** を「Read repository contents and packages permissions」(読み取りのみ)にする
2. 同じ場所の「Allow GitHub Actions to create and approve pull requests」は**オフ**のまま
3. **Fork pull request workflows from outside collaborators** を「Require approval for all external contributors」にする
4. Save

## 2. GitHub App「bantohan-control」を作る

番頭はんの制御ジョブだけが使う専用の App です。ロックの記録、判定結果、マージ、ワークフローの起動はこの App だけが行います。

1. chiemaru 組織の `Settings` → 左下の `Developer settings` → `GitHub Apps` → `New GitHub App`
2. 入力する項目
   - GitHub App name: `bantohan-control`(使われていて作れない場合は `bantohan-control-chiemaru` など。名前は「メモ」)
   - Homepage URL: `https://github.com/chiemaru/bantohan-pilot`
   - Webhook: **Active のチェックを外す**
3. **Repository permissions**(ここに書いたもの以外は「No access」のまま)
   - Actions: Read and write
   - Commit statuses: Read and write
   - Contents: Read and write
   - Issues: Read and write
   - Pull requests: Read and write
   - Metadata: Read-only(自動で付きます)
   - **Workflows と Administration は付けない**(No access のまま)
4. Where can this GitHub App be installed?: **Only on this account**
5. `Create GitHub App` を押す
6. 作成後の画面で次を「メモ」: **App ID**、**Client ID**
7. 同じ画面の下の `Private keys` → `Generate a private key`。`.pem` ファイルがダウンロードされます(手順4で使います。使い終わったらPCから削除してください)
8. 左の `Install App` → chiemaru の `Install` → **Only select repositories** → `bantohan-pilot` だけを選ぶ → Install

## 3. STG 用の Cloudflare アカウント

STG専用のアカウントを新しく作ります(他の用途と混ぜないため)。無料プランで足ります。

1. https://dash.cloudflare.com/sign-up でアカウントを作る(STG専用のメールアドレス推奨)
2. 左の `Workers & Pages` を開き、`workers.dev` のサブドメインを決める(画面の案内に従う)
3. **初期版を置く**: `Create` → `Start with Hello World!` → Worker name を **`bantohan-pilot-stg`** にして `Deploy`。これが最初の「Shinが最後にOKした版」(戻し先)になります
4. 表示された URL(`https://bantohan-pilot-stg.<サブドメイン>.workers.dev`)を「メモ」(STGのURL)
5. 右上のアカウントメニュー、または `Workers & Pages` の右側に出る **Account ID** を「メモ」
6. **書き込み用トークン**: 右上の人型アイコン → `My Profile` → `API Tokens` → `Create Token` → 「**Edit Cloudflare Workers**」テンプレートの `Use template` → Account Resources を「このアカウント」に、Zone Resources は「All zones from an account」でこのアカウント → `Continue to summary` → `Create Token`。表示されたトークンを、すぐ手順4の Environment `stg` に登録します(この画面を閉じると二度と表示されません。ほかの場所には保存しない)
7. **読み取り用トークン**: もう一度 `Create Token` → 一番下の `Custom token` → 名前 `bantohan-read`、Permissions に「Account」「Workers Scripts」「Read」を1行だけ → Account Resources は「このアカウント」→ 作成。手順4の Environment `control` と `notify` に登録します

## 4. Environment(秘密の置き場所)を作る

`Settings` → `Environments` → `New environment` で、次の6つを作ります。**どれも** `Deployment branches and tags` を「Selected branches and tags」にして、`main` だけを追加してください。

| Environment | 追加の設定 | Secrets(`Add environment secret`) |
| --- | --- | --- |
| `control` | なし | `BANTOHAN_APP_PRIVATE_KEY`(手順2の .pem ファイルの中身をすべて。`-----BEGIN` から `END...-----` まで)、`CF_READ_TOKEN`(手順3-7)、`SLACK_WEBHOOK_URL`(手順6)、`JIRA_EMAIL` と `JIRA_API_TOKEN`(第2段階の前に。今は空でよい) |
| `stg` | なし | `CLOUDFLARE_API_TOKEN`(手順3-6の書き込み用) |
| `stg-signoff` | **Required reviewers** に `shin-arita` だけを入れる。**「Allow administrators to bypass configured protection rules」のチェックを外す**。Wait timer は無し | なし |
| `claude` | なし | `CLAUDE_CODE_OAUTH_TOKEN`(手順5) |
| `notify` | なし | `CF_READ_TOKEN`(手順3-7と同じ値)、`SLACK_WEBHOOK_URL`(手順6と同じ値) |
| `codex-request` | なし | `BANTOHAN_DOTS_TOKEN`(chiemaru-bantohan のトークン。権限は公開リポジトリへのコメントだけ。Codex に `@codex review` を頼むときだけ使う) |

## 5. Claude Code のトークン(Max プラン)

Claude ジョブが Max プランで動くためのトークンです。どのPCでも1回だけ行えば済みます。

1. PCのターミナルで `claude setup-token` を実行(Claude Code が入っていなければ、先に https://docs.claude.com/ja/docs/claude-code/setup の手順で入れる)
2. ブラウザでログインすると、ターミナルにトークンが表示されます
3. それを Environment `claude` の `CLAUDE_CODE_OAUTH_TOKEN` に登録(ほかには保存しない)

## 6. Slack の通知先

1. Slack で通知用のチャンネル(例 `#bantohan-events`)を作る
2. https://api.slack.com/apps → `Create New App` → `From scratch` → 名前 `bantohan-notify`、ワークスペースを選ぶ
3. `Incoming Webhooks` をオン → `Add New Webhook to Workspace` → 通知用チャンネルを選ぶ
4. 表示された Webhook URL を Environment `control` と `notify` の `SLACK_WEBHOOK_URL` に登録

## 7. リポジトリ変数

`Settings` → `Secrets and variables` → `Actions` → `Variables` タブ → `New repository variable`。**変数は公開のログに出ることがあるので、秘密は入れない**でください。

| 名前 | 値 |
| --- | --- |
| `BANTOHAN_PAUSED` | `true`(試験の準備が終わるまで止めておく) |
| `BANTOHAN_APP_ID` | 手順2の App ID |
| `BANTOHAN_APP_CLIENT_ID` | 手順2の Client ID |
| `BANTOHAN_APP_LOGIN` | `<Appの名前>[bot]`(例 `bantohan-control[bot]`) |
| `BANTOHAN_OWNER_LOGIN` | `shin-arita` |
| `BANTOHAN_DOTS_LOGIN` | `chiemaru-bantohan` |
| `BANTOHAN_CLAUDE_APP_LOGIN` | `claude[bot]`(第1段階で実際の値を確かめる) |
| `BANTOHAN_CODEX_LOGIN` | `chatgpt-codex-connector[bot]`(V-04で実際の値を確かめる) |
| `BANTOHAN_CODEX_CLEAN_PATTERN` | 空のまま(V-04で決める) |
| `BANTOHAN_STG_URL` | 手順3-4のSTGのURL(最後の `/` は付けない) |
| `CF_ACCOUNT_ID` | 手順3-5の Account ID |
| `CF_SCRIPT_NAME` | `bantohan-pilot-stg` |
| `JIRA_BASE_URL` | 第2段階の前に(例 `https://chiemaru.atlassian.net`) |

## 8. ルールセット(最初のPRがマージされた後に行う)

`Settings` → `Rules` → `Rulesets` → `New ruleset` → `New branch ruleset`。4つ作ります。どれも Enforcement status は **Active**。

**(a) `main-protect`**: Target branches → `Include default branch`。Bypass list は**空**
- Restrict deletions: オン
- Block force pushes: オン
- Require a pull request before merging: オン、Required approvals は **0**
- Require status checks to pass: オン → 「Require branches to be up to date before merging」もオン → `Add checks` で `bantohan-gate` を追加し、右の歯車(ソース)で **bantohan-control** を選ぶ(「Any source」にしない)

**(b) `main-update-restrict`**: Target branches → `Include default branch`。Bypass list → `Add bypass` → Apps の **bantohan-control**(Always allow)
- Restrict updates: オン

**(c) `bantohan-lock`**: Target branches → `Add target` → `Include by pattern` → `bantohan-lock`。Bypass list → **bantohan-control**
- Restrict creations、Restrict updates、Restrict deletions: オン

**(d) `bantohan-lock-hard`**: Target は (c) と同じ `bantohan-lock`。Bypass list は**空**
- Restrict deletions、Block force pushes: オン

ルールセットを作った後は、mainを人が直接変えることはできなくなります。守るファイルを変えるときは、設計書の「番頭はんを止めて管理者が手作業で行う」手順に従います。

## 9. 初期版の登録

1. Issue「番頭はん 制御用」(ラベル `bantohan-control`)に、`/bantohan init` とだけ書いてコメントする
2. 数分後、同じIssueに「初期版を accepted として登録しました」と返事が付き、ブランチ `bantohan-lock` ができていれば完了
3. 返事が無いときは `Actions` → `bantohan-command` の実行ログを見てください(Claudeに聞いてもらえれば調べます)

ここまでで第1段階(制御の検証)を始められます。`BANTOHAN_PAUSED` は検証の手順の中で `false` にします。

## 10. 第2段階の前に(今はまだ不要)

- **Dots 用の GitHub アカウント** `chiemaru-bantohan` を作り、`Settings` → `Collaborators and teams` → `Add people` で **Triage** 権限で招待する
- **Codex**: ChatGPT の Codex 設定で、GitHub 連携と `bantohan-pilot` の自動コードレビューを有効にする
- **Jira**: 読み取り用のAPIトークン(https://id.atlassian.com/manage-profile/security/api-tokens)を作り、Environment `control` の `JIRA_EMAIL`・`JIRA_API_TOKEN`、変数 `JIRA_BASE_URL` を登録。Jira の状態(To Do / AI Ready / In Progress / In Review / STG確認待ち / Done / Blocked)と、AI Ready になったら Slack `#ai-ready` へ投稿する Automation を作る
- **Dots**: カスタムルールとタスク(設計書の「Dotsカスタムルール」の章のとおり)

## 11. 守るファイルのマージを承認1回にする(bantohan-protected-merge)

守るファイル(`.github/**`、`CLAUDE.md`、`wrangler.toml`)を含むPRは、ワークフロー `bantohan-protected-merge` が「止める→ルールセット2つを無効→HEADを指定してマージ→有効に戻す→再開」を1回の実行で行います。Shin さんは Environment の承認ボタンを1回押すだけです。

- **専用 App** `bantohan-protected-merge`: このワークフローと `bantohan-resume`(再開)専用。他の用途には使わない。権限は Repository permissions の Administration・Variables・Contents・Pull requests・Workflows を Read and write、Actions を Read-only(Metadata は自動で Read-only)。Webhook はオフ。`chiemaru/bantohan-pilot` だけにインストール
- **Environment** `protected-merge`: Required reviewers は Shin だけ、Deployment branches は `main` だけ。Secrets に `BANTOHAN_PM_APP_PRIVATE_KEY`(App の秘密鍵)と `SLACK_WEBHOOK_URL`
- **変数** `BANTOHAN_PM_APP_CLIENT_ID`(App の Client ID)
- 使い方: PR 番号と確認した HEAD の SHA を指定して起動し、Shin さんが承認。守るファイルを含まないPR、ロックが FREE でないとき、番頭はんの実行が動いているとき、承認後に PR へ push されたときはマージしません。成否にかかわらずルールセットと `BANTOHAN_PAUSED` を元に戻して読み直し、戻せなければ Slack に緊急通知します

## 12. 停止と再開(bantohan-pause / bantohan-resume)

`BANTOHAN_PAUSED` を手で変える代わりに、Issue「番頭はん 制御用」に命令を書きます。

- 止める: `/bantohan pause` または `/bantohan pause <理由>`(Dots・Shin)。`bantohan-pause` が `true` にして Slack に知らせます。守るファイルのマージ中なら、終わった後にもう一度 `true` にします
- 再開: `/bantohan resume`(Dots・Shin)。`bantohan-resume` が Slack に承認ページのリンクを出し、Shin さんが Environment `protected-merge` で承認したときだけ `false` にします。ルールセットが有効でないとき、守るファイルのマージが終わらないときは再開しません
- 準備: `bantohan-control` App に Repository permissions の **Variables: Read and write** を足し、インストール先で権限の追加を承認する(止める側の書き込みに使う。トークンを作るのは `bantohan-pause` だけ)
