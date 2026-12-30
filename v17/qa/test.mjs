// V17 static QA: file checks only. Asal 2-phone call test alag hai (QA-REPORT).
import { readFileSync, existsSync } from "fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const worker = readFileSync(new URL("../proxy/worker.js", import.meta.url), "utf8");
const config = readFileSync(new URL("../config.js", import.meta.url), "utf8");
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? "PASS " : "FAIL ") + name); };
// V16 preserved
t("v17 badge", html.includes(">v17.21</span>"));
t("sign tab preserved", html.includes('id="panelSign"') && html.includes('id="btnLive"'));
t("text tab preserved", html.includes('id="panelText"') && html.includes('id="avatarVideo"'));
t("voice preserved speakText", html.includes("async function speakText"));
t("auto voice preserved", html.includes('id="btnAutoVoice"'));
t("sample preserved", existsSync(new URL("../sample.mp4", import.meta.url)));
t("no api key in html", !/sk-[A-Za-z0-9]{10,}/.test(html) && !html.includes("SIGN_SPEAK_API_KEY="));
// Call module
for (const id of ["panelCall","tabCall","btnCreateRoom","btnJoinRoom","btnScanQr","localVideo","remoteVideo","btnMute","btnCamOff","btnFlipCam","btnEndCall","btnCallTranslate","btnCaptions","callAvatarVideo","emergencyGrid","historyOptIn","phoneNumberIn","btnTelCall","qrBox","inviteLink"])
  t("id " + id, html.includes('id="' + id + '"'));
t("webrtc pc", html.includes("new RTCPeerConnection"));
t("stun free", html.includes("stun:stun.l.google.com"));
t("turn config slot", config.includes("turnUrl"));
t("signaling ws", html.includes("/signal/") && html.includes("new WebSocket"));
t("room code crypto", html.includes("crypto.getRandomValues"));
t("invite link room param", html.includes("?room="));
t("qr generate", html.includes("new QRCode"));
t("qr scan barcode", html.includes("BarcodeDetector"));
t("tel link sim honest", html.includes('"tel:"') && html.includes("SIM"));
t("emergency phrases", html.includes("I need a doctor") && html.includes("Call emergency services"));
t("history opt-in only", html.includes("historyOptIn\")") && html.includes("sb-history"));
t("asl not psl label", html.includes("ASL only, not PSL"));
t("reconnect ice restart", html.includes("restartIce"));
t("cleanup tracks stop", html.includes("getTracks().forEach(t=>t.stop())"));
// Worker
t("worker old routes kept", worker.includes("/audio/speech") && worker.includes("/realtime/client_secrets"));
t("worker signal route", worker.includes('startsWith("/signal/")'));
t("worker room DO", worker.includes("export class CallRoom"));
t("worker max 2 peers", worker.includes("peers.size >= 2"));
t("worker msg allowlist", worker.includes('"offer","answer","ice","chat","leave"'));
t("worker secret untouched ref", worker.includes("env.SIGN_SPEAK_API_KEY"));
t("disabled grey", html.includes("button:disabled") && html.includes("grayscale(1)"));
t("stun both servers", html.includes("stun:stun.cloudflare.com:3478"));
t("turn honest blocked", html.includes("TURN setup: BLOCKED"));
t("avatar short loop", html.includes("avatarPlays<2") && html.includes("callAvatarPlays<2"));
t("sim button always visible", html.includes('id="btnTelCall" class="big go teldisabled"') && html.includes("renderTel"));
t("no urdu in english status", !html.includes('callStatus("Connection gir') && !html.includes('callStatus("Camera badal') && !html.includes('callStatus("Avatar ban'));
// JS syntax of inline script
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
let syntaxOk = true;
for (const s of scripts) { try { new Function(s); } catch (e) { syntaxOk = false; console.log("syntax error:", e.message); } }
t("inline JS syntax", syntaxOk && scripts.length >= 1);
console.log(`\nQA ${pass}/${pass + fail} pass`);
process.exit(fail ? 1 : 0);
