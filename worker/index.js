// Targetyan: static site + one tiny API route.
// POST /api/newsletter  ->  validates the email, then forwards it to formsubmit.co
// so the owner's inbox address never appears in the page source.
// Everything else is served from the static assets (see wrangler.jsonc).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname !== "/api/newsletter") return env.ASSETS.fetch(request);

    if (request.method !== "POST") return json({ success: false, error: "method" }, 405, { Allow: "POST" });

    // Same-site requests only (blocks other websites from posting to this endpoint).
    const origin = request.headers.get("Origin");
    if (origin && new URL(origin).host !== url.host) return json({ success: false, error: "origin" }, 403);

    if (!(request.headers.get("Content-Type") || "").includes("application/json"))
      return json({ success: false, error: "type" }, 415);
    const len = Number(request.headers.get("Content-Length") || 0);
    if (len > 2048) return json({ success: false, error: "size" }, 413);

    let data;
    try { data = await request.json(); } catch { return json({ success: false, error: "json" }, 400); }

    // Honeypot: bots fill hidden fields. Pretend it worked, send nothing.
    if (data._honey) return json({ success: true });

    const email = String(data.email || "").trim().toLowerCase();
    if (email.length > 254 || !EMAIL_RE.test(email)) return json({ success: false, error: "email" }, 422);

    if (!env.NOTIFY_EMAIL) return json({ success: false, error: "config" }, 500);

    try {
      const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(env.NOTIFY_EMAIL)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email,
          offer: "10% discount",
          page: String(data.page || "").slice(0, 120),
          _subject: "Targetyan newsletter signup (10% off)",
          _template: "table",
          _captcha: "false",
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || out.success === false || out.success === "false") return json({ success: false, error: "upstream" }, 502);
      return json({ success: true });
    } catch {
      return json({ success: false, error: "upstream" }, 502);
    }
  },
};
