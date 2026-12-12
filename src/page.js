// 試験用の1ページ。チケットの実装はここ(と src/ の下)を変える。
export const TITLE = "番頭はん 試験ページ";

export function renderPage() {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE}</title>
</head>
<body>
<main>
<h1>${TITLE}</h1>
<p id="notice">番頭はんの試験チケットで追加した案内です。</p>
<p id="message">このページは番頭はんの動作確認用です。</p>
</main>
<footer id="copyright">© 2026 chiemaru</footer>
</body>
</html>`;
}
