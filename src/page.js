// 試験用の1ページ。チケットの実装はここ(と src/ の下)を変える。
export const TITLE = "番頭はん 試験ページ";

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderPage(name) {
  const greeting = name
    ? `\n<p id="greeting">こんにちは、${escapeHtml(name)}さん</p>`
    : "";
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE}</title>
</head>
<body>
<main>
<h1>${TITLE}</h1>${greeting}
<p id="notice">番頭はんの試験チケットで追加した案内です。</p>
<p id="message">このページは番頭はんの動作確認用です。</p>
</main>
<footer id="copyright">© 2026 chiemaru</footer>
</body>
</html>`;
}
