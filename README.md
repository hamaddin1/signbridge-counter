# SignBridge Counter

Two-way ASL counter translator for the Sign-Speak IRIS 5 Hackathon.
Deaf customer signs to camera → English text + speech. Shopkeeper/pharmacist
types → signing avatar reply. 12 one-tap preset phrases (emergency / pharmacy / shop),
English + Roman Urdu, mobile-first.

## Architecture
- Static page (`index.html`, `config.js`) — no API key in the browser, ever.
- Live mode calls a small serverless proxy (`proxy/worker.js`, Cloudflare Workers
  free tier) which holds the Sign-Speak key server-side and forwards only:
  - `POST /sign/translations` (+ `GET /sign/translations/:id` polling)
  - `POST /sign/generations` (+ `GET /sign/generations/:id` polling)
  to `https://api.sign-speak.com/v1` with `Authorization: Bearer <key>`.
- Clip cap 20s in the app, 25MB cap in the proxy.
- If `proxyBaseUrl` in `config.js` is empty the app runs in clearly-labelled DEMO mode.

## Run locally
`python3 -m http.server 8765` then open `http://localhost:8765` (camera needs localhost/https).

Built by Hamad Din with Muse (Meta AI) for the IRIS 5 Hackathon, Dec 2026.
