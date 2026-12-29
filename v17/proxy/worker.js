// SignBridge Counter proxy — Cloudflare Worker (free tier, no card).
// API key sirf Worker secret mein: wrangler secret put SIGN_SPEAK_API_KEY
// App browser se key kabhi nahi bhejti; proxy server-side Bearer lagata hai.
const UPSTREAM = "https://api.sign-speak.com/v1";
const ALLOWED = [
  /^\/sign\/translations$/,
  /^\/sign\/translations\/[A-Za-z0-9_-]+$/,
  /^\/sign\/generations$/,
  /^\/sign\/generations\/[A-Za-z0-9_-]+$/,
  /^\/realtime\/client_secrets$/,
  /^\/audio\/speech$/,
];
const MAX_BODY = 25 * 1024 * 1024; // 25MB clip cap

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "*";
    if (request.method === "OPTIONS") return new Response(null, { headers: cors(origin) });
    if (url.pathname === "/health") {
      return Response.json({ ok: true, keyConfigured: !!env.SIGN_SPEAK_API_KEY }, { headers: cors(origin) });
    }
    if (url.pathname.startsWith("/signal/")) {
      // V17 call signaling: room code 4-8 harf/number, sirf WebSocket upgrade.
      const code = url.pathname.slice("/signal/".length).toUpperCase();
      if (!/^[A-Z0-9]{4,8}$/.test(code)) return Response.json({ error: "bad_room" }, { status: 400, headers: cors(origin) });
      if (request.headers.get("Upgrade") !== "websocket") return Response.json({ error: "websocket_required" }, { status: 426, headers: cors(origin) });
      if (!env.ROOMS) return Response.json({ error: "signaling_not_deployed" }, { status: 503, headers: cors(origin) });
      const id = env.ROOMS.idFromName(code);
      return env.ROOMS.get(id).fetch(request);
    }
    if (!ALLOWED.some((r) => r.test(url.pathname))) {
      return Response.json({ error: "not_allowed" }, { status: 404, headers: cors(origin) });
    }
    if (!env.SIGN_SPEAK_API_KEY) {
      return Response.json({ error: "key_not_configured" }, { status: 503, headers: cors(origin) });
    }
    const len = Number(request.headers.get("Content-Length") || 0);
    if (len > MAX_BODY) return Response.json({ error: "clip_too_large" }, { status: 413, headers: cors(origin) });

    const headers = new Headers();
    headers.set("Authorization", "Bearer " + env.SIGN_SPEAK_API_KEY);
    const ct = request.headers.get("Content-Type");
    if (ct) headers.set("Content-Type", ct);

    let body = request.method === "GET" ? undefined : request.body;
    if (url.pathname === "/audio/speech") {
      // Text-to-speech: sirf POST, chhota text cap taake credit mehfooz rahe.
      // App {input: "text"} bhejti hai. Docs mein input ki limit 4096 hai,
      // lekin counter ke jumlay chhotay hotay hain, is liye 1000 ka cap hai.
      if (request.method !== "POST") {
        return Response.json({ error: "method_not_allowed" }, { status: 405, headers: cors(origin) });
      }
      let payload = null;
      try { payload = await request.json(); } catch (e) { payload = null; }
      const raw = payload && (typeof payload.input === "string" ? payload.input
        : payload.input && typeof payload.input.text === "string" ? payload.input.text
        : typeof payload.text === "string" ? payload.text : "");
      const text = String(raw || "").trim().slice(0, 1000);
      if (!text) return Response.json({ error: "text_required" }, { status: 400, headers: cors(origin) });
      headers.set("Content-Type", "application/json");
      headers.set("Accept", "audio/mpeg, audio/*, application/json");
      // Live API ka exact speech body docs mein saaf nahi mila. Pehle sab se
      // seedha format try karo; sirf validation error (400/404/422) par agla
      // format try hota hai. Auth/credit/rate error par dobara try nahi hota.
      const variants = [
        { input: text },
        { input: { text } },
        { text },
        { input: text, voice: "female" },
        { input: text, model: "FEMALE" },
      ];
      let last = null;
      for (const variant of variants) {
        const upstream = await fetch(UPSTREAM + "/audio/speech", {
          method: "POST",
          headers,
          body: JSON.stringify(variant),
        });
        if (upstream.ok || ![400, 404, 422].includes(upstream.status)) {
          const out = new Headers(upstream.headers);
          for (const [k, v] of Object.entries(cors(origin))) out.set(k, v);
          return new Response(upstream.body, { status: upstream.status, headers: out });
        }
        last = upstream;
        try { await upstream.text(); } catch (e) {}
      }
      return Response.json({ error: "speech_rejected" }, { status: last ? last.status : 400, headers: cors(origin) });
    }
    if (url.pathname === "/realtime/client_secrets") {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify({ session: { modalities: ["slr"], slr: {
        model: "iris.5.glance",
        interim: { model: "iris.5.glimpse", rate_hz: 2 },
        fps: 15
      } }, expires_after_seconds: 120 });
    }
    const upstream = await fetch(UPSTREAM + url.pathname + url.search, {
      method: request.method,
      headers,
      body,
    });
    const out = new Headers(upstream.headers);
    for (const [k, v] of Object.entries(cors(origin))) out.set(k, v);
    return new Response(upstream.body, { status: upstream.status, headers: out });
  },
};

// V17: ek room = ek Durable Object. Sirf 2 banday, message doosray ko relay.
// Koi recording/storage nahi: offer/answer/ICE/chat sirf guzarta hai.
export class CallRoom {
  constructor(state) { this.state = state; this.peers = new Set(); }
  async fetch(request) {
    if (this.peers.size >= 2) {
      const pair = new WebSocketPair();
      pair[1].accept();
      pair[1].send(JSON.stringify({ type: "room-full" }));
      pair[1].close(1013, "room full");
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    const pair = new WebSocketPair();
    const ws = pair[1];
    ws.accept();
    const isSecond = this.peers.size === 1;
    this.peers.add(ws);
    if (isSecond) {
      // Pehle walay ko bolo: doosra aa gaya, offer bhejo.
      for (const p of this.peers) if (p !== ws) { try { p.send(JSON.stringify({ type: "peer-joined" })); } catch (e) {} }
    }
    ws.addEventListener("message", (ev) => {
      const data = typeof ev.data === "string" ? ev.data : "";
      if (!data || data.length > 65536) return; // size cap, abuse rokna
      let msg; try { msg = JSON.parse(data); } catch (e) { return; }
      if (!["offer","answer","ice","chat","leave"].includes(msg.type)) return;
      if (msg.type === "chat" && typeof msg.text === "string") msg.text = msg.text.slice(0, 500);
      const out = JSON.stringify(msg);
      for (const p of this.peers) if (p !== ws) { try { p.send(out); } catch (e) {} }
    });
    const bye = () => {
      if (!this.peers.has(ws)) return;
      this.peers.delete(ws);
      for (const p of this.peers) { try { p.send(JSON.stringify({ type: "peer-left" })); } catch (e) {} }
    };
    ws.addEventListener("close", bye);
    ws.addEventListener("error", bye);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
}
