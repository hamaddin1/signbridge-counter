// SignBridge Connect v17 config. API key kabhi yahan nahi dalna.
window.SIGNBRIDGE_CONFIG = {
  proxyBaseUrl: "https://signbridge-proxy.pone0473.workers.dev",
  // Signaling (call room) isi Worker par hai, deploy ke baad yehi URL chalega.
  signalingUrl: "https://signbridge-proxy.pone0473.workers.dev",
  model: "iris.5.glimpse",
  fallbackModel: "iris.5.glance",
  maxClipSeconds: 12,
  // TURN: khaali = sirf STUN (muft). Kuch sakht networks (office/4G NAT) par
  // call nahi judegi. TURN lagana ho to yahan service ka URL/username/
  // credential dalo — muft mahdood options hain, zyada use paid hota hai.
  turnUrl: "",
  turnUsername: "",
  turnCredential: ""
};
