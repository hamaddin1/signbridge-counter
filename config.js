// SignBridge Counter config. API key kabhi yahan nahi dalna.
// Live mode ke liye serverless proxy ka URL yahan rakho (key proxy ke paas rehti hai).
window.SIGNBRIDGE_CONFIG = {
  proxyBaseUrl: "https://signbridge-proxy.pone0473.workers.dev",          // e.g. "https://your-proxy.example.com" — khaali = DEMO mode
  model: "iris.5.glance",
  maxClipSeconds: 20
};
