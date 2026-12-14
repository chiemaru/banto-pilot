import { renderPage } from "./page.js";
import { MERGE_SHA } from "./build-info.js";

// /__version は番頭はんの受け入れテストが最初に照合する「版を返す口」。
// version_id は Cloudflare が付ける版のID、merge_sha はビルドしたマージコミット。
export function handle(request, env) {
  const url = new URL(request.url);
  if (url.pathname === "/__version") {
    const meta = env?.CF_VERSION_METADATA ?? {};
    return new Response(
      JSON.stringify({ version_id: meta.id ?? null, merge_sha: MERGE_SHA }),
      { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } },
    );
  }
  if (url.pathname === "/health") {
    return new Response(JSON.stringify({ status: "ok", name: "bantohan-pilot" }), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "x-app-version": MERGE_SHA,
      },
    });
  }
  if (url.pathname === "/"|| url.pathname === "/index.html") {
    return new Response(renderPage(url.searchParams.get("name"), new Date(), url.searchParams.get("msg")), {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  }
  return new Response("Not Found", { status: 404 });
}

export default {
  fetch(request, env) {
    return handle(request, env);
  },
};
