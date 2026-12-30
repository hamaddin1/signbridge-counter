# SignBridge Counter

Two-way ASL counter translator for the Sign-Speak IRIS 5 Hackathon.
Deaf customer signs to camera → English text + speech. Shopkeeper/pharmacist
types → signing avatar reply. 12 one-tap preset phrases (emergency / pharmacy / shop),
English + Roman Urdu, mobile-first. Live demo: https://hamaddin1.github.io/signbridge-counter/

## How it works
- **Live mode (fast):** WebRTC realtime session — interim words appear while
  signing, final answer ~2–3 seconds after stopping (IRIS 5 Glance final,
  Glimpse interim at 2 Hz). The browser never sees the API key: the proxy
  mints a short-lived client secret with fixed session settings.
- **Clip mode (backup):** record up to 12s → `POST /sign/translations`
  (IRIS 5 Glimpse, automatic Glance fallback on empty result) → big text +
  Speak button. A built-in sample clip (avatar-signed "Hello, I need this
  medicine please") lets anyone test recognition without knowing ASL.
- **Text → Sign:** type or tap a preset phrase → `POST /sign/generations`
  signing avatar video with caption.
- **Voice:** results and typed replies are spoken via `POST /audio/speech`
  (server MP3 through the proxy), with browser speech as backup.

## Architecture
- Static page (`index.html`, `config.js`) — no API key in the browser, ever.
- Live mode calls a small serverless proxy (`proxy/worker.js`, Cloudflare Workers
  free tier) which holds the Sign-Speak key server-side and forwards only:
  - `POST /sign/translations` (+ `GET /sign/translations/:id` polling)
  - `POST /sign/generations` (+ `GET /sign/generations/:id` polling)
  - `POST /realtime/client_secrets` (fixed session config, 120s expiry)
  - `POST /audio/speech` (text-to-speech MP3, text capped at 1000 chars)
  Four Sign-Speak API surfaces in total, all through the proxy.
  to `https://api.sign-speak.com/v1` with `Authorization: Bearer <key>`.
- Clip cap 12s in the app, 25MB cap in the proxy.
- If `proxyBaseUrl` in `config.js` is empty the app runs in clearly-labelled DEMO mode.

## Run locally
`python3 -m http.server 8765` then open `http://localhost:8765` (camera needs localhost/https).

Built by Hamad Din with Muse (Meta AI) for the IRIS 5 Hackathon, Dec 2026.
