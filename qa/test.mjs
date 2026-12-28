import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url),'utf8');
const cfg = fs.readFileSync(new URL('../config.js', import.meta.url),'utf8');
let pass=0, fail=0;
const t=(name,cond)=>{ cond?pass++:fail++; console.log((cond?'PASS':'FAIL')+' '+name); };

// Extract pure parsing helpers and run them for real.
const grab = name => {
  const m = html.match(new RegExp('function '+name+'\\([\\s\\S]*?\\n\\}'));
  return m ? m[0] : '';
};
const helpers = ['cleanText','parseTranslation','parseAvatarUrl','jobDone','jobFailed'].map(grab).join('\n');
const api = new Function(helpers + '; return {parseTranslation, parseAvatarUrl, jobDone, jobFailed};')();

// Screenshot wala asal case: completed, text khaali, segments khaali
const shot = {caption_file:null,completed_at:1798478399,confidence:null,created_at:1798478387,error:null,segments:[],sign_language:"ase",status:"completed",text:"",usage:{input_seconds:6.18}};
t('screenshot case: empty text, no JSON', api.parseTranslation(shot) === '');
t('text field pehle', api.parseTranslation({text:' Hello ',segments:[{text:'x'}]}) === 'Hello');
t('segments join, undefined skip', api.parseTranslation({text:'',segments:[{text:'Hi'},{},{text:'there'}]}) === 'Hi there');
t('transcript fallback', api.parseTranslation({transcript:'Yo'}) === 'Yo');
t('output.text fallback', api.parseTranslation({output:{text:'Out'}}) === 'Out');
t('null/garbage safe', api.parseTranslation(null)==='' && api.parseTranslation('x')==='' && api.parseTranslation({text:42})==='');
t('avatar url https only', api.parseAvatarUrl({output:{url:'https://a.b/v.mp4'}})==='https://a.b/v.mp4' && api.parseAvatarUrl({output:{url:'javascript:alert(1)'}})==='');
t('jobDone completed empty', api.jobDone(shot) === true);
t('jobFailed error field', api.jobFailed({status:'completed',error:'x'}) === true);

t('raw JSON kabhi nahi', !html.includes('JSON.stringify(j'));
t('empty message Roman Urdu', html.includes('Koi ishaara samajh nahi aaya, dobara try karo'));
t('empty message English', html.includes('No sign was understood'));
t('overflow wrap result', html.includes('overflow-wrap:anywhere') && html.includes('.result{'));
t('body overflow-x hidden', html.includes('overflow-x:hidden'));
t('avatar video element rehta hai', html.includes('id="avatarVideo"') && !html.includes('avatarBox").innerHTML'));
t('avatar url DOM se, innerHTML nahi', html.includes('video.src = url'));
t('sample live mein API nahi bhejta', html.includes('btnSample").onclick = ()=>{') && !html.includes('translateClip(new Blob([]'));
t('viewport meta', html.includes('width=device-width'));
t('max-width 720', html.includes('max-width:720px'));
t('LIVE/DEMO badge', html.includes('id="modeBadge"') && html.includes('"LIVE"') && html.includes('"DEMO"'));
t('no api key in html', !/api[_-]?key\s*[:=]\s*["'][A-Za-z0-9]/.test(html) && !html.includes('sk-'));
t('proxy url config mein', cfg.includes('signbridge-proxy.pone0473.workers.dev'));
t('model glance', cfg.includes('iris.5.glance'));
t('MediaRecorder + guard', html.includes('MediaRecorder') && html.includes('typeof MediaRecorder'));
t('getUserMedia camera', html.includes('getUserMedia'));
t('clip cap 20s', cfg.includes('maxClipSeconds: 20') && html.includes('maxClipSeconds'));
t('mime params strip', html.includes('.split(";")[0]'));
t('sign translations endpoint', html.includes('/sign/translations'));
t('sign generations endpoint', html.includes('/sign/generations'));
t('polling + timeout', html.includes('pollJob') && html.includes('AbortController'));
t('speech synthesis + guard', html.includes('SpeechSynthesisUtterance') && html.includes('speechSynthesis" in window'));
t('12 presets', (html.match(/\["/g)||[]).length>=12 && html.includes('Call an ambulance'));
t('english/roman urdu switch', html.includes('langUr') && html.includes('data-ur'));
t('lang saved, safe storage', html.includes('sb-lang') && html.includes('try{ return localStorage'));
t('big touch buttons 72px', html.includes('min-height:72px'));
t('preset min-height 76px', html.includes('min-height:76px'));
t('two tabs', html.includes('tabSign') && html.includes('tabText'));
t('empty text guard', html.includes('Type something first'));
t('camera fail message', html.includes('Camera could not open'));
t('error retry message', html.includes('try again'));
t('ASL honesty footer', html.includes('American Sign Language (ASL)'));
t('demo sample label', html.includes('DEMO sample'));
t('textarea maxlength', html.includes('maxlength="300"'));
t('no external CDN', !/https?:\/\/cdn/.test(html));
t('config loaded', html.includes('src="config.js"'));
t('busy/race guards', html.includes('signBusy') && html.includes('avatarToken'));
console.log(`\nQA: ${pass}/${pass+fail} pass`);
process.exit(fail?1:0);
