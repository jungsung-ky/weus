/* ═══════════════════════════════════════════════════════════
   위어스 살롱 수첩 v6 · 핵심 (도구 · 햅틱 · 캐릭터 · 선생님 분리 저장소 · 계산 · 라우터)
   ═══════════════════════════════════════════════════════════ */
'use strict';

/* ── 작은 도구 ─────────────────────────────────────────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const e = esc;
const uid = (p = 'i') => p + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const p2 = n => String(n).padStart(2, '0');

/* ── 날짜 ──────────────────────────────────────────────── */
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const todayStr = () => ymd(new Date());
const parseYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const addMonths = (s, n) => { const d = parseYmd(s); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return ymd(d); };
const monthKey = s => String(s).slice(0, 7);
const WEEK = '일월화수목금토';
const weekday = s => WEEK[parseYmd(s).getDay()];
const dayLabel = s => { const d = parseYmd(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${weekday(s)})`; };
const dayLabelLong = s => { const d = parseYmd(s); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${weekday(s)})`; };
const dayShort = s => { const d = parseYmd(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
const relDay = s => { const t = todayStr(); return s === t ? '오늘' : s === addDays(t, 1) ? '내일' : s === addDays(t, -1) ? '어제' : null; };
const timeLabel = t => { if (!t) return '시간 미정'; const [a, b] = String(t).split(':').map(Number); return `${a < 12 ? '오전' : '오후'} ${a % 12 || 12}:${p2(b || 0)}`; };
const nowISO = () => new Date().toISOString();
const isoDay = iso => { const d = new Date(iso); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const agoLabel = iso => { const s = isoDay(iso); const r = relDay(s); return r || dayShort(s); };
const monthsBetweenDays = (a, b) => { const da = parseYmd(a), db = parseYmd(b); return Math.round((db - da) / 86400000); };

/* ── 숫자 표기 ─────────────────────────────────────────── */
const num = n => Math.round(Number(n) || 0).toLocaleString('ko-KR');
const won = n => num(n) + '원';
const wonShort = n => {
  n = Math.round(Number(n) || 0);
  if (n === 0) return '0원';
  if (Math.abs(n) >= 100000000) return (n / 100000000).toFixed(1).replace(/\.0$/, '') + '억원';
  if (Math.abs(n) >= 10000) { const w = n / 10000; return (Math.abs(w) >= 100 ? Math.round(w) : Math.round(w * 10) / 10) + '만원'; }
  return won(n);
};
const wonShort2 = n => {
  n = Math.round(Number(n) || 0);
  if (n === 0) return '0원';
  if (Math.abs(n) >= 100000000) return (n / 100000000).toFixed(1).replace(/\.0$/, '') + '억';
  if (Math.abs(n) >= 10000) { const w = n / 10000; return (Math.abs(w) >= 100 ? Math.round(w) : Math.round(w * 10) / 10) + '만'; }
  return num(n);
};
const pct = (cur, base) => {
  if (!base) return null;
  return Math.round(((cur - base) / Math.abs(base)) * 1000) / 10;
};
const deltaHtml = (cur, base) => {
  const p = pct(cur, base);
  if (p === null) return `<div class="delta">전월 대비 —</div>`;
  const cls = p > 0 ? 'up' : p < 0 ? 'down' : '';
  const arrow = p > 0 ? '▲ ' : p < 0 ? '▼ ' : '';
  return `<div class="delta ${cls}">${arrow}${Math.abs(p)}% 전월 대비</div>`;
};
const phoneFmt = v => { const d = String(v || '').replace(/\D/g, ''); if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`; if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`; return String(v || ''); };

/* ── 아이콘 (한 벌의 선 아이콘) ─────────────────────────── */
const ICO = {
  home: '<path d="M4 10.6 12 4l8 6.6V19a1.5 1.5 0 0 1-1.5 1.5h-4.2v-5.8H9.7v5.8H5.5A1.5 1.5 0 0 1 4 19Z"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  card: '<rect x="2.8" y="5.5" width="18.4" height="13" rx="3"/><path d="M2.8 9.8h18.4M6.5 14.8h3.5"/>',
  users: '<circle cx="9" cy="8.4" r="3.2"/><path d="M3.4 19.4c.6-3.3 2.8-4.9 5.6-4.9s5 1.6 5.6 4.9"/><path d="M15.4 5.6a3 3 0 0 1 0 5.6M17.4 14.9c1.8.5 2.9 1.9 3.3 4.2"/>',
  grid: '<rect x="4" y="4" width="6.4" height="6.4" rx="2"/><rect x="13.6" y="4" width="6.4" height="6.4" rx="2"/><rect x="4" y="13.6" width="6.4" height="6.4" rx="2"/><rect x="13.6" y="13.6" width="6.4" height="6.4" rx="2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5 7.1 7.1M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6"/>',
  moon: '<path d="M20 14.5A7.6 7.6 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
  bell: '<path d="M18 9.2a6 6 0 1 0-12 0c0 6-2.2 6.4-2.2 6.4h16.4S18 15.2 18 9.2Z"/><path d="M10 19.2a2.2 2.2 0 0 0 4 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  chev: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.4 4.4L19 7.5"/>',
  find: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  chart: '<path d="M4 20h16"/><rect x="6" y="11" width="3" height="6" rx="1"/><rect x="11" y="6" width="3" height="11" rx="1"/><rect x="16" y="9" width="3" height="8" rx="1"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  ai: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="m18.3 14.6.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9Z"/>',
  receipt: '<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8Z"/><path d="M9 8h6M9 12h6M9 16h3.5"/>',
  wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 16.5Z"/><path d="M15.5 12H21"/>',
  scissors: '<circle cx="6.5" cy="7" r="2.6"/><circle cx="6.5" cy="17" r="2.6"/><path d="m8.8 8.6 10 7.4M8.8 15.4l10-7.4"/>',
  box: '<path d="m12 3 8 4.4v9.2L12 21l-8-4.4V7.4Z"/><path d="M4 7.4 12 12l8-4.6M12 12v9"/>',
  user: '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.5 20c.7-3.8 3.7-5.8 7.5-5.8s6.8 2 7.5 5.8"/>',
  ticket: '<path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1.6a2.4 2.4 0 0 0 0 4.8V16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1.6a2.4 2.4 0 0 0 0-4.8Z"/><path d="M14.5 6v12" stroke-dasharray="2 2.6"/>',
  coupon: '<path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1.6a2.4 2.4 0 0 0 0 4.8V16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1.6a2.4 2.4 0 0 0 0-4.8Z"/><path d="m9 15 6-6"/><circle cx="9.3" cy="9.4" r=".8"/><circle cx="14.7" cy="14.6" r=".8"/>',
  diamond: '<path d="M6 4h12l4 5-10 11L2 9Z"/><path d="M2 9h20M9 4l3 5 3-5M9 9l3 11 3-11"/>',
  medal: '<circle cx="12" cy="14.5" r="5"/><path d="m8 3 2.2 5M16 3l-2.2 5"/><path d="m12 12 .9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3Z"/>',
  building: '<path d="M4 20V6.5L12 3l8 3.5V20"/><path d="M2.5 20h19M8 10h2M14 10h2M8 14h2M14 14h2M10 20v-3h4v3"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.2v2.3M12 18.5v2.3M3.2 12h2.3M18.5 12h2.3M5.8 5.8l1.6 1.6M16.6 16.6l1.6 1.6M18.2 5.8l-1.6 1.6M7.4 16.6l-1.6 1.6"/>',
  folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.6 5.6 3.6 8.5s-1.2 5.9-3.6 8.5c-2.4-2.6-3.6-5.6-3.6-8.5S9.6 6.1 12 3.5Z"/>',
  chat: '<path d="M12 4c-4.8 0-8.5 3-8.5 6.9 0 2.5 1.5 4.6 3.8 5.8l-.8 3.8 4-2.5c.5.1 1 .1 1.5.1 4.8 0 8.5-3 8.5-6.9S16.8 4 12 4Z"/><path d="M8.5 11.2h.01M12 11.2h.01M15.5 11.2h.01" stroke-width="2.6"/>',
  phone: '<path d="M6.4 3.8h2.8l1.3 3.7-1.9 1.5a11.5 11.5 0 0 0 5.3 5.3l1.5-1.9 3.7 1.3v2.8a2 2 0 0 1-2.2 2C10 19.3 4.7 14 3.3 6.8a2 2 0 0 1 2-2.2Z"/>',
  book: '<path d="M4 5.5a2 2 0 0 1 2-2h5.5v17H6a2 2 0 0 1-2-2Z"/><path d="M20 5.5a2 2 0 0 0-2-2h-5.5v17H18a2 2 0 0 0 2-2Z"/>',
  bug: '<rect x="7.5" y="8" width="9" height="11" rx="4.5"/><path d="M9 8a3 3 0 0 1 6 0M3.5 11.5H7M17 11.5h3.5M3.5 16H7M17 16h3.5M12 8v11"/>',
  star: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1.2"/><path d="M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7M12 8v12.5M12 8C10.5 4 6 4.2 6.5 6.6 6.9 8.3 10 8 12 8Zm0 0c1.5-4 6-3.8 5.5-1.4C17.1 8.3 14 8 12 8Z"/>',
  share: '<path d="M12 15V4M8 7.5 12 3.5l4 4M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M5.5 15.5A2 2 0 0 1 4 13.7V6a2 2 0 0 1 2-2h7.7a2 2 0 0 1 1.8 1.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  edit: '<path d="M4 20h4.2L19 9.2 14.8 5 4 15.8Z"/><path d="m13 6.8 4.2 4.2"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12.2a1.5 1.5 0 0 0 1.5 1.3h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7M10 11v5.5M14 11v5.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1.2-1.2"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
  bank: '<path d="M3.5 9.5 12 4l8.5 5.5M5.5 10v8M10 10v8M14 10v8M18.5 10v8M3.5 20h17"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 2-.9 2-1.9 0-1.4-1.2-1.6-1.2-2.9 0-1 .8-1.7 1.9-1.7h1.8a4 4 0 0 0 4-4c0-3.6-3.8-6.5-8.5-6.5Z"/><circle cx="7.8" cy="11" r=".9"/><circle cx="10.4" cy="7.6" r=".9"/><circle cx="14.6" cy="7.6" r=".9"/>',
};

function icon(name, cls = 'ico') {
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICO[name] || ''}</svg>`;
}

/* ── 캐릭터: 하늘색 ㅁ자 모양 친구 ───────────────────────── */
function chari(size = 56, mood = 'idle', cls = '') {
  const happy = mood === 'happy';
  const mouth = happy
    ? '<path d="M26.5 38.2c1.6 3.4 9.4 3.4 11 0" stroke="#1c2b3a" stroke-width="2.5" fill="#ff8fa8" stroke-linecap="round" stroke-linejoin="round"/>'
    : '<path d="M27.5 39.6c1.6 2 7.4 2 9 0" stroke="#1c2b3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  const eyes = happy
    ? '<path d="M20.4 32.6c1-1.8 5.2-1.8 6.2 0" stroke="#1c2b3a" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M37.4 32.6c1-1.8 5.2-1.8 6.2 0" stroke="#1c2b3a" stroke-width="2.8" fill="none" stroke-linecap="round"/>'
    : '<ellipse class="ce" cx="24" cy="32" rx="3.5" ry="4.3" fill="#1c2b3a"/><ellipse class="cb2" cx="40" cy="32" rx="3.5" ry="4.3" fill="#1c2b3a"/><circle cx="25.2" cy="30.4" r="1.1" fill="#fff"/><circle cx="41.2" cy="30.4" r="1.1" fill="#fff"/>';
  return `<span class="chari ${happy ? 'happy' : ''} ${cls}" style="width:${size}px;height:${size}px" aria-hidden="true">
<svg viewBox="0 0 64 64">
  <g class="cb"><g class="ct">
    <rect x="20.5" y="50" width="8" height="6" rx="3" fill="#5aabf2"/>
    <rect x="35.5" y="50" width="8" height="6" rx="3" fill="#5aabf2"/>
    <rect x="8" y="10" width="48" height="43" rx="15" fill="#bfe4ff" stroke="#5aabf2" stroke-width="3.2"/>
    <path d="M16.5 19.5c1-2.2 3.8-3.2 6.6-3.2" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".85"/>
    ${eyes}
    <ellipse cx="16.2" cy="38.8" rx="3.5" ry="2.1" fill="#ff98b2" opacity=".6"/>
    <ellipse cx="47.8" cy="38.8" rx="3.5" ry="2.1" fill="#ff98b2" opacity=".6"/>
    ${mouth}
  </g></g>
</svg></span>`;
}

/* ── 햅틱(손맛): Android 진동 · iOS 스위치 햅틱 · WebAudio 톡 · 누름 스케일 ── */
const UA = navigator.userAgent || '';
const isIOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const iosVer = (() => { const m = UA.match(/OS (\d+)[_.](\d+)/); return m ? +m[1] + (+m[2]) / 100 : 0; })();
const hasVibrate = typeof navigator.vibrate === 'function';
let audioCtx = null;
let lastSwitchAt = 0;

function audioTick(strong = false) {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    if (!audioCtx) audioCtx = new C();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(strong ? 760 : 940, t);
    o.frequency.exponentialRampToValueAtTime(300, t + 0.045);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(strong ? 0.05 : 0.03, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
    o.connect(g).connect(audioCtx.destination);
    o.start(t); o.stop(t + 0.075);
  } catch (_) { /* 소리 없이 조용히 넘어감 */ }
}

// iOS Safari 17.4+ 의 <input type=checkbox switch> 는 켜고 끌 때 시스템 햅틱이 울린다.
// input 자체의 .click() 은 소용없고, 감싼 label 을 누를 때만 동작한다(알려진 우회법).
function iosSwitchHaptic(kind = 'tap') {
  const fire = () => {
    try {
      const label = document.createElement('label');
      label.setAttribute('aria-hidden', 'true');
      label.style.display = 'none';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('switch', '');
      input.tabIndex = -1;
      label.appendChild(input);
      document.body.appendChild(label);
      label.click();
      setTimeout(() => label.remove(), 50);
    } catch (_) { /* 미지원 브라우저는 그냥 지나감 */ }
  };
  if (Date.now() - lastSwitchAt < 70) return;
  lastSwitchAt = Date.now();
  fire();
  if (kind === 'confirm') setTimeout(fire, 110);
  if (kind === 'error') { setTimeout(fire, 110); setTimeout(fire, 220); }
}

function haptic(kind = 'tap') {
  if (DB && DB.settings && DB.settings.haptics === false) return 'off';
  if (hasVibrate) {
    try { navigator.vibrate(kind === 'confirm' ? [8, 30, 8] : kind === 'error' ? [14, 40, 14] : 8); } catch (_) {}
    return 'vibrate';
  }
  if (isIOS) {
    iosSwitchHaptic(kind);
    if (!(iosVer >= 17.4)) audioTick(kind !== 'tap');
    return 'ios-switch';
  }
  audioTick(kind !== 'tap');
  return 'audio';
}

/* ── 저장소 · 선생님(디자이너)별 분리 ─────────────────── */
const DES_KEY = 'weus_v6_designers';
const SESSION_KEY = 'weus_v6_session';
const DEFAULT_DESIGNERS = [
  { id: 'd_seong', name: '정성군', role: '대표 원장', shop: '성균 정님의 샵', pin: '7778', sample: true },
  { id: 'd_haneul', name: '김하늘', role: '디자이너', shop: '하늘 헤어', pin: '1111', sample: true },
];
let CUR = null;   // 지금 로그인한 선생님
let DB = null;
function getDesigners() {
  try {
    const raw = localStorage.getItem(DES_KEY);
    if (raw) { const arr = JSON.parse(raw); if (Array.isArray(arr) && arr.length) return arr; }
  } catch (_) {}
  try { localStorage.setItem(DES_KEY, JSON.stringify(DEFAULT_DESIGNERS)); } catch (_) {}
  return DEFAULT_DESIGNERS.slice();
}
function saveDesigners(list) { try { localStorage.setItem(DES_KEY, JSON.stringify(list)); } catch (_) {} }
function dbKey(id) { return 'weus_v6_' + id; }

function defaultGrades() {
  return [
    { id: 'g_new', name: '신규', color: '#0e9f6e', discount: 0, minSpend: 0, minVisits: 0, isNew: true },
    { id: 'g_basic', name: '일반', color: '#3182f6', discount: 0, minSpend: 0, minVisits: 1 },
    { id: 'g_vip', name: 'VIP', color: '#d9952b', discount: 10, minSpend: 300000, minVisits: 5 },
    { id: 'g_vvip', name: 'VVIP', color: '#7c5cf0', discount: 15, minSpend: 800000, minVisits: 15 },
  ];
}
function defaultServices() {
  return [
    { id: 's1', name: '레이어드 컷', cat: '커트', price: 35000, min: 50 },
    { id: 's2', name: '남성 가일 컷', cat: '커트', price: 25000, min: 40 },
    { id: 's3', name: '소프트 젤리펌', cat: '펌', price: 160000, min: 160 },
    { id: 's4', name: '레이어드 빌드펌', cat: '펌', price: 150000, min: 150 },
    { id: 's5', name: '남성 가일 다운펌', cat: '펌', price: 80000, min: 80 },
    { id: 's6', name: '애쉬 베이지 염색', cat: '염색', price: 130000, min: 110 },
    { id: 's7', name: '뿌리염색', cat: '염색', price: 70000, min: 60 },
    { id: 's8', name: '수분 클리닉', cat: '클리닉', price: 45000, min: 40 },
  ];
}
function freshDB() {
  const t = todayStr();
  const who = CUR || { id: 'd_seong', name: '정성군', shop: '성균 정님의 샵' };
  return {
    v: 6,
    designerId: who.id,
    designerName: who.name,
    createdAt: Date.now(),
    shop: { name: who.shop || (who.name + '님의 샵'), owner: who.name, phone: '', address: '', bizNo: '', memo: '' },
    hours: { open: '10:00', close: '20:00', closedDays: [0] },
    online: { enabled: false, slug: 'seonggyun', deposit: false, depositAmount: 10000, notice: '예약을 남겨 주시면 매장에서 확인 후 연락드려요.' },
    settings: { dark: false, font: 'normal', haptics: true, notif: true },
    plan: { name: 'PRO', trialStart: t, trialEnd: addDays(t, 31) },
    checklist: { services: true, shop: false, hours: false, online: false, booking: false, sale: false, hidden: false },
    referrer: 'WEUS-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
    services: defaultServices(),
    serviceCats: ['커트', '펌', '염색', '클리닉', '기타'],
    products: [],
    customers: [],
    bookings: [],
    payments: [],
    expenses: [],
    inventory: [],
    passes: [],
    customerPasses: [],
    coupons: [],
    issued: [],
    staff: [{ id: 'st1', name: '성균', role: '대표 원장', phone: '', active: true }],
    grades: defaultGrades(),
    points: { rate: 1, minAmount: 10000, exclude: [] },
    docs: [],
    branches: [],
    feedback: [],
    reviews: [],
    naver: { linked: false, link: '', placeUrl: '', notice: '네이버 예약으로 들어온 예약은 매장 확인 후 확정됩니다.', lastImport: '' },
    chats: [],
    alimtalk: {
      enabled: false,
      templates: [
        { id: 't1', name: '예약 확정 안내', on: true, text: '[{shop}] {name}님, {date} {time} {service} 예약이 확정됐어요. 찾아오는 길에 궁금한 점이 있으면 편하게 연락 주세요.' },
        { id: 't2', name: '방문 하루 전 안내', on: true, text: '[{shop}] {name}님, 내일 {time} {service} 예약이 있어요. 편한 마음으로 방문해 주세요.' },
        { id: 't3', name: '결제 완료 안내', on: false, text: '[{shop}] {name}님, 오늘 {service} 결제 금액은 {amount}이에요. 적립 포인트는 {point}P입니다. 감사합니다.' },
      ],
    },
    callerId: { enabled: false },
  };
}
function normalizeDB(d) {
  const base = freshDB();
  const out = Object.assign(base, d || {});
  out.shop = Object.assign(base.shop, (d && d.shop) || {});
  out.hours = Object.assign(base.hours, (d && d.hours) || {});
  out.online = Object.assign(base.online, (d && d.online) || {});
  out.settings = Object.assign(base.settings, (d && d.settings) || {});
  out.plan = Object.assign(base.plan, (d && d.plan) || {});
  out.checklist = Object.assign(base.checklist, (d && d.checklist) || {});
  out.points = Object.assign(base.points, (d && d.points) || {});
  out.naver = Object.assign(base.naver, (d && d.naver) || {});
  out.callerId = Object.assign(base.callerId, (d && d.callerId) || {});
  if (d && d.alimtalk) out.alimtalk = Object.assign(base.alimtalk, d.alimtalk);
  ['services', 'serviceCats', 'products', 'customers', 'bookings', 'payments', 'expenses', 'inventory', 'passes', 'customerPasses', 'coupons', 'issued', 'staff', 'grades', 'docs', 'branches', 'feedback', 'reviews', 'chats'].forEach(k => { if (!Array.isArray(out[k])) out[k] = base[k]; });
  out.v = 6;
  return out;
}
function persist() {
  if (!CUR) return false;
  try { localStorage.setItem(dbKey(CUR.id), JSON.stringify(DB)); if (typeof SRV !== 'undefined') SRV.kick(); return true; }
  catch (_) { toast('이 기기의 저장 공간이 부족해요 (사진이 많으면 저장이 안 될 수 있어요)'); return false; }
}
function loadDB(id) {
  try {
    const raw = localStorage.getItem(dbKey(id));
    if (raw) { const d = JSON.parse(raw); if (d) return normalizeDB(d); }
  } catch (_) {}
  const d = freshDB();
  try { localStorage.setItem(dbKey(id), JSON.stringify(d)); } catch (_) {}
  return d;
}
const save = () => persist();

/* ── 취향 설정 적용 ────────────────────────────────────── */
function applyPrefs() {
  if (!DB) return;
  const html = document.documentElement;
  html.dataset.theme = DB.settings.dark ? 'dark' : 'light';
  html.dataset.font = DB.settings.font || 'normal';
  const tc = DB.settings.dark ? '#0e1014' : '#f5f6f8';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', tc);
}

/* ── 재방문 주기 · 상담톡 · 사진 (v6) ─────────────────── */
const CYCLE_DAYS = { '커트': 49, '남성커트': 35, '뿌리염색': 42, '염색': 56, '펌': 84, '다운펌': 49, '클리닉': 28 };
const CYCLE_LABEL = { '커트': '6~8주', '남성커트': '3~5주', '뿌리염색': '4~8주', '염색': '6~8주', '펌': '2~4개월', '다운펌': '6~8주', '클리닉': '3~4주' };
function tagsFromNames(names) {
  const out = [];
  String(names || '').split(/[+,·/\n]/).forEach(n => {
    const s = n.trim(); if (!s) return;
    let t = null;
    if (/뿌리/.test(s)) t = '뿌리염색';
    else if (/다운펌/.test(s)) t = '다운펌';
    else if (/펌/.test(s)) t = '펌';
    else if (/클리닉/.test(s)) t = '클리닉';
    else if (/염색|컬러/.test(s)) t = '염색';
    else if (/커트/.test(s)) t = (/남성|가일|남자/.test(s) ? '남성커트' : '커트');
    if (t && !out.includes(t)) out.push(t);
  });
  return out;
}
function tagsOfCustomer(c) {
  if (!c) return [];
  if (Array.isArray(c.tags) && c.tags.length) return c.tags.slice();
  const ps = paymentsOf(c.id);
  if (!ps.length) return [];
  return tagsFromNames(ps[0].items.map(i => i.name).join(','));
}
function cycleDaysOf(c) {
  const tags = tagsOfCustomer(c);
  const ds = tags.map(t => CYCLE_DAYS[t]).filter(Boolean);
  return ds.length ? Math.round(ds.reduce((a, b) => a + b, 0) / ds.length) : 42;
}
function nextContactOf(c) {
  const a = custAgg(c.id);
  if (!a.lastVisit) return null;
  const cycle = cycleDaysOf(c);
  const date = c.nextContact || addDays(a.lastVisit, cycle);
  return { date, cycle, last: a.lastVisit, diff: monthsBetweenDays(todayStr(), date) };
}
function dueContacts(limit = 6) {
  const t = todayStr();
  const list = [];
  DB.customers.forEach(c => {
    const n = nextContactOf(c); if (!n) return;
    if (n.date <= addDays(t, 7)) list.push({ c, n });
  });
  list.sort((a, b) => (a.n.date > b.n.date ? 1 : -1));
  return list.slice(0, limit);
}
function agoPhrase(fromYmd, toYmd) {
  const d = monthsBetweenDays(fromYmd, toYmd || todayStr());
  if (d < 0) return `D-${Math.abs(d)}`;
  if (d < 14) return `${d}일 전`;
  if (d < 60) return `${Math.round(d / 7)}주 전`;
  return `${Math.max(1, Math.round(d / 30))}개월 전`;
}
function lastTreatmentLine(c) {
  if (c && c.recipe) return c.recipe;
  const ps = paymentsOf(c.id);
  if (!ps.length) return '';
  return ps[0].items.filter(i => i.type !== 'pass').map(i => i.name).join(' + ');
}
function unreadChats() { return (DB.chats || []).reduce((a, ch) => a + (ch.unread || 0), 0); }
function chatOfCustomer(cid) { return (DB.chats || []).find(ch => ch.customerId === cid) || null; }
function chatTimeNow() { const d = new Date(); const h = d.getHours(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${p2(d.getMinutes())}`; }

// 사진을 작게 줄여 dataURL 로 (저장 공간 절약)
function fileToPhoto(file, cb) {
  if (!file) return;
  const fr = new FileReader();
  fr.onload = () => {
    const img = new Image();
    img.onload = () => {
      try {
        const max = 720;
        const sc = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        cb(cv.toDataURL('image/jpeg', 0.72));
      } catch (_) { cb(fr.result); }
    };
    img.onerror = () => cb(null);
    img.src = fr.result;
  };
  fr.readAsDataURL(file);
}

/* ── 계산: 고객 · 등급 · 통계 ───────────────────────────── */
const paidPayments = () => DB.payments.filter(p => !p.refunded);
const paymentsOf = cid => paidPayments().filter(p => p.customerId === cid).sort((a, b) => (a.at < b.at ? 1 : -1));
function custAgg(cid) {
  const ps = paymentsOf(cid);
  let total = 0, first = null, last = null;
  ps.forEach(p => { total += p.total || 0; const d = isoDay(p.at); if (!last || d > last) last = d; if (!first || d < first) first = d; });
  return { visits: ps.length, total, firstVisit: first, lastVisit: last };
}
function gradeOf(c) {
  if (c.gradeManual) { const g = DB.grades.find(x => x.id === c.gradeManual); if (g) return g; }
  const a = custAgg(c.id);
  if (a.visits === 0) { const g = DB.grades.find(x => x.isNew); if (g) return g; }
  let pick = DB.grades.find(x => !x.isNew) || DB.grades[0];
  let best = -1;
  DB.grades.forEach(g => {
    if (g.isNew) return;
    const okS = g.minSpend > 0 && a.total >= g.minSpend;
    const okV = g.minVisits > 0 && a.visits >= g.minVisits;
    if ((okS || okV) && (g.minSpend + g.minVisits * 1000) >= best) { best = g.minSpend + g.minVisits * 1000; pick = g; }
  });
  return pick;
}
const custById = id => DB.customers.find(c => c.id === id) || null;
const svcById = id => DB.services.find(s => s.id === id) || null;
const staffById = id => DB.staff.find(s => s.id === id) || null;
const passById = id => DB.passes.find(p => p.id === id) || null;

function payItemsLabel(p) {
  if (!p || !p.items || !p.items.length) return '결제';
  const names = p.items.map(i => i.name + (i.qty > 1 ? ` ×${i.qty}` : ''));
  return names.join(', ');
}

function homeStats() {
  const t = todayStr(), m = monthKey(t), lmSameDay = addMonths(t, -1), lm = monthKey(lmSameDay);
  const lmDay = Number(lmSameDay.slice(8, 10));
  const ps = paidPayments();
  const sumOn = d => ps.filter(p => isoDay(p.at) === d).reduce((a, p) => a + p.total, 0);
  const todayRev = sumOn(t), lyRev = sumOn(lmSameDay);
  const monthRev = ps.filter(p => monthKey(isoDay(p.at)) === m).reduce((a, p) => a + p.total, 0);

  const bks = DB.bookings.filter(b => b.status !== 'canceled');
  const todayBk = bks.filter(b => b.date === t).length;
  const lyBk = bks.filter(b => b.date === lmSameDay).length;

  const newThisMonth = DB.customers.filter(c => ymd(new Date(c.createdAt)).slice(0, 7) === m).length;
  const newLastMonth = DB.customers.filter(c => { const d = ymd(new Date(c.createdAt)); return d.slice(0, 7) === lm && Number(d.slice(8, 10)) <= lmDay; }).length;
  const totalNew = DB.customers.length;

  // 재방문율: 이번 달 결제 고객 중 이전에 결제 이력이 있었던 비중
  const payersOfMonth = mk => {
    const set = new Set();
    ps.forEach(p => { if (p.customerId && monthKey(isoDay(p.at)) === mk) set.add(p.customerId); });
    return set;
  };
  const rateOf = (mk, dayLimit) => {
    const set = payersOfMonth(mk);
    let ret = 0, n = 0;
    set.forEach(cid => {
      if (dayLimit && Number(isoDay(ps.find(p => p.customerId === cid && monthKey(isoDay(p.at)) === mk).at).slice(8, 10)) > dayLimit) return;
      n++;
      const earlier = ps.some(p => p.customerId === cid && isoDay(p.at) < mk + '-01');
      if (earlier) ret++;
    });
    return n ? Math.round((ret / n) * 100) : null;
  };
  const revisit = rateOf(m) == null ? 0 : rateOf(m);
  const revisitPrev = rateOf(lm) == null ? 0 : rateOf(lm);

  return {
    todayRev, todayRevPrev: lyRev, monthRev,
    todayBk, todayBkPrev: lyBk,
    newThisMonth, newLastMonth, totalNew,
    revisit, revisitPrev,
  };
}

/* ── 샘플 데이터 ───────────────────────────────────────── */
function loadSample() {
  const t = todayStr();
  const base = DB.services.length ? DB.services.slice() : defaultServices();
  const sid = name => (base.find(s => s.name === name) || { name, price: 0 }).price;
  const mkPay = (cid, cname, daysAgo, time, items, opt = {}) => {
    const date = addDays(t, -daysAgo);
    const gross = items.reduce((a, i) => a + i.price * (i.qty || 1), 0);
    const discount = opt.discount || 0;
    const total = gross - discount;
    const earned = Math.floor(total * DB.points.rate / 100);
    return {
      id: uid('p'), at: `${date}T${time}:00`, date, customerId: cid, customerName: cname,
      items, gross, discount, pointsUsed: 0, couponIssueId: opt.couponIssueId || null, total, method: opt.method || 'card',
      pointsEarned: earned, bookingId: opt.bookingId || null, passUse: [],
    };
  };
  const item = (name, qty = 1, price) => ({ type: 'service', name, price: price == null ? sid(name) : price, qty });

  const custs = [
    ['김민지', '010-2345-6789', 90, '인스타그램', '가는 모발 · 애쉬브라운 · 펌 주기 3개월'],
    ['최수아', '010-3456-7890', 76, '지인소개', '밝은 톤 선호 · 수분 클리닉 단골'],
    ['이준호', '010-4567-8901', 70, '네이버', '옆머리 뜸 · 가일 다운펌 선호'],
    ['한지우', '010-5678-9012', 48, '인스타그램', '곱슬 매직 · 손상도 적음'],
    ['박서연', '010-6789-0123', 30, '네이버', '레이어드 컷 선호'],
    ['윤도현', '010-7890-1234', 26, '워크인', '직모 · 가르마 펌 주기 2달'],
    ['강도윤', '010-8901-2345', 12, '지인소개', '남성 커트 + 다운펌'],
    ['장미영', '010-9012-3456', 60, '인스타그램', '펌과 염색을 함께 하는 단골'],
    ['조은비', '010-1122-3344', 4, '인스타그램', '뿌리염색 자주 함'],
    ['신하은', '010-2233-4455', 2, '워크인', '첫 방문 · 상담 예정'],
    ['오세훈', '010-3344-5566', 0, '네이버', '첫 방문 예약'],
    ['박서윤', '010-5555-6666', 96, '인스타그램', '뿌리염색 자주 함 · 두피 예민'],
    ['서지안', '010-6666-7777', 92, '네이버', '손상모 · 펌 주기 3개월'],
    ['정다은', '010-7777-8888', 45, '지인소개', '클리닉 단골'],
  ].map(([name, phone, ago, channel, memo], i) => ({
    id: 'c' + (i + 1), name, phone, channel, memo, points: 0,
    createdAt: parseYmd(addDays(t, -ago)).getTime() + 3600000, gradeManual: null,
  }));
  const C = i => custs[i];
  const cname = i => custs[i].name, cid = i => custs[i].id;
  // 사진 자리(예시 그림) · 시술 태그 · 배합 메모 · 알레르기
  const samplePhoto = (label, c1, c2) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="300" height="380" fill="url(#g)"/><circle cx="150" cy="160" r="70" fill="#f6d7c6"/><path d="M80 160c0-62 30-98 70-98s70 36 70 98c0 26-8 44-16 54-6-42-18-68-54-68s-48 26-54 68c-8-10-16-28-16-54z" fill="${label === '후' ? '#b98d62' : '#2b2523'}"/><rect x="100" y="234" width="100" height="116" rx="22" fill="#ffffff" opacity=".82"/><text x="150" y="360" font-size="22" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-weight="700">${label}</text></svg>`);
  custs[0].tags = ['커트', '뿌리염색']; custs[0].recipe = '뿌리 7.0+7.1 / 3% / 애쉬 브라운'; custs[0].allergy = '염색약 알레르기 (가려움)';
  custs[0].photos = { before: samplePhoto('전', '#8d93a1', '#4c5566'), after: samplePhoto('후', '#d6bda0', '#9b7a55') };
  custs[1].tags = ['클리닉', '커트']; custs[1].recipe = '수분 클리닉 2제 · 열 6분'; custs[1].allergy = '';
  custs[1].photos = { before: samplePhoto('전', '#9aa3ad', '#5a6674'), after: samplePhoto('후', '#c9e3e8', '#7aa9b5') };
  custs[2].tags = ['남성커트', '다운펌']; custs[2].recipe = '옆미리 6mm · 다운펌 6분'; custs[2].allergy = ''; custs[2].photos = { before: '', after: '' };
  custs[3].tags = ['펌']; custs[3].recipe = '젤리펌 2제 · 중간 물결'; custs[3].allergy = ''; custs[3].photos = { before: '', after: '' };
  custs[4].tags = ['커트']; custs[4].recipe = '레이어드 1단계 · 앞머리 컬링'; custs[4].allergy = ''; custs[4].photos = { before: samplePhoto('전', '#a8a29b', '#6e675f'), after: samplePhoto('후', '#e2d2bf', '#b0936e') };
  custs[11].tags = ['뿌리염색']; custs[11].recipe = '뿌리 5.5 / 6%'; custs[11].allergy = ''; custs[11].photos = { before: '', after: '' };
  custs[12].tags = ['펌']; custs[12].recipe = '빌드펌 2제 · 손상모'; custs[12].allergy = ''; custs[12].photos = { before: '', after: '' };
  custs[13].tags = ['클리닉']; custs[13].recipe = '단백질 클리닉'; custs[13].allergy = ''; custs[13].photos = { before: '', after: '' };

  const payments = [];
  const add = (ci, ago, time, items, opt) => payments.push(mkPay(cid(ci), cname(ci), ago, time, items, opt));
  // 김민지 (VVIP)
  add(0, 88, '14:00', [item('레이어드 빌드펌')]);
  add(0, 70, '11:30', [item('애쉬 베이지 염색')]);
  add(0, 60, '15:00', [item('뿌리염색')]);
  add(0, 41, '13:30', [item('수분 클리닉'), item('레이어드 컷')]);
  add(0, 30, '12:00', [{ type: 'pass', name: '커트 6회권', price: 180000, qty: 1 }]);
  add(0, 22, '14:00', [item('소프트 젤리펌')]);
  add(0, 1, '11:00', [item('레이어드 컷')]);
  // 장미영 (VVIP)
  add(7, 58, '13:00', [item('소프트 젤리펌')]);
  add(7, 44, '14:30', [item('애쉬 베이지 염색'), item('수분 클리닉')]);
  add(7, 30, '12:30', [item('레이어드 빌드펌')]);
  add(7, 19, '15:00', [item('애쉬 베이지 염색')]);
  add(7, 12, '11:00', [item('소프트 젤리펌'), item('레이어드 컷')]);
  add(7, 5, '16:00', [item('수분 클리닉')]);
  // 최수아
  add(1, 72, '11:00', [item('수분 클리닉')]);
  add(1, 50, '14:00', [item('레이어드 컷')]);
  add(1, 33, '13:00', [item('애쉬 베이지 염색'), item('수분 클리닉')]);
  add(1, 20, '15:30', [{ type: 'pass', name: '클리닉 5회권', price: 200000, qty: 1 }]);
  add(1, 16, '12:00', [item('수분 클리닉')]);
  // 이준호
  add(2, 66, '19:00', [item('남성 가일 다운펌')]);
  add(2, 45, '19:30', [item('남성 가일 컷')]);
  add(2, 28, '18:30', [item('남성 가일 다운펌')]);
  add(2, 20, '19:00', [item('남성 가일 컷')]);
  add(2, 9, '19:30', [item('남성 가일 컷')]);
  // 한지우
  add(3, 44, '14:00', [item('소프트 젤리펌')]);
  add(3, 20, '15:00', [item('수분 클리닉')]);
  // 박서연 (생일 쿠폰 사용)
  add(4, 27, '11:00', [item('레이어드 컷')]);
  // 윤도현
  add(5, 23, '18:00', [item('남성 가일 다운펌')]);
  // 강도윤
  add(6, 10, '12:00', [item('남성 가일 컷'), item('남성 가일 다운펌')]);
  // 오늘 결제 2건
  add(0, 0, '11:30', [item('레이어드 컷')]);
  add(1, 0, '15:00', [item('수분 클리닉')]);
  // 3개월 이상 지난 손님 (연락할 때가 된 손님 예시)
  add(11, 96, '14:00', [item('뿌리염색')]);
  add(12, 92, '13:00', [item('소프트 젤리펌')]);
  add(13, 45, '11:00', [item('수분 클리닉'), item('레이어드 컷')]);
  payments.sort((a, b) => (a.at < b.at ? 1 : -1));

  // 쿠폰
  const coupons = [
    { id: 'cp1', name: '신규 고객 10,000원 할인', type: 'amount', value: 10000, minAmount: 50000, validUntil: addDays(t, 30), active: true, createdAt: Date.now() - 86400000 * 20 },
    { id: 'cp2', name: '생일 축하 15% 할인', type: 'percent', value: 15, minAmount: 30000, validUntil: addDays(t, 30), active: true, createdAt: Date.now() - 86400000 * 20 },
  ];
  const birthdayIssued = { id: 'is_park', couponId: 'cp2', customerId: cid(4), issuedAt: Date.now() - 86400000 * 12, used: true, usedAt: Date.now() - 86400000 * 8 };
  const issued = [
    birthdayIssued,
    { id: 'is_sin', couponId: 'cp1', customerId: cid(9), issuedAt: Date.now() - 86400000 * 1, used: false },
    { id: 'is_jo', couponId: 'cp1', customerId: cid(8), issuedAt: Date.now() - 86400000 * 3, used: false },
  ];
  // 생일 쿠폰 결제(박서연 -8일) — 할인 적용된 결제로 교체
  const bPay = mkPay(cid(4), cname(4), 8, '11:20', [item('애쉬 베이지 염색')], { discount: 19500, couponIssueId: birthdayIssued.id, method: 'card' });
  payments.push(bPay);
  birthdayIssued.paymentId = bPay.id;
  payments.sort((a, b) => (a.at < b.at ? 1 : -1));

  // 포인트 = 결제 적립 합계
  custs.forEach(c => { c.points = payments.filter(p => p.customerId === c.id).reduce((a, p) => a + p.pointsEarned, 0); });

  const staff = [
    { id: 'st1', name: '성균', role: '대표 원장', phone: '010-7778-9504', active: true },
    { id: 'st2', name: '김하늘', role: '디자이너', phone: '010-2468-1357', active: true },
  ];
  const bk = (ago, time, ci, sname, status, staffId, memo = '') => {
    const d = addDays(t, ago);
    return { id: uid('b'), date: d, time, customerId: cid(ci), customerName: cname(ci), serviceId: (base.find(s => s.name === sname) || {}).id || null, serviceName: sname, price: sid(sname), staffId, status, memo, channel: '매장', createdAt: Date.now() - 3600000 * 20 };
  };
  const bookings = [
    bk(0, '11:00', 0, '레이어드 컷', 'done', 'st1', '마지막 컷'),
    bk(0, '15:00', 1, '수분 클리닉', 'done', 'st2'),
    bk(0, '14:00', 6, '남성 가일 다운펌', 'pending', 'st1'),
    bk(0, '16:30', 9, '레이어드 컷', 'pending', 'st2', '첫 방문'),
    bk(1, '11:00', 8, '뿌리염색', 'pending', 'st1'),
    bk(1, '15:30', 10, '남성 가일 컷', 'pending', 'st1', '첫 방문'),
    bk(3, '13:00', 4, '애쉬 베이지 염색', 'pending', 'st2'),
    bk(5, '11:00', 3, '소프트 젤리펌', 'pending', 'st1'),
  ];
  // 오늘 완료 예약에 결제 연결
  const todayDone = bookings.filter(b => b.date === t && b.status === 'done');
  todayDone.forEach(b => { const p = payments.find(x => x.customerId === b.customerId && isoDay(x.at) === t); if (p) { p.bookingId = b.id; b.paymentId = p.id; } });

  DB.customers = custs;
  DB.services = base;
  DB.payments = payments;
  DB.bookings = bookings;
  DB.staff = staff;
  DB.coupons = coupons;
  DB.issued = issued;
  DB.expenses = [
    { id: uid('x'), date: addDays(t, -24), cat: '임대료', title: '12월 임대료', amount: 1800000 },
    { id: uid('x'), date: addDays(t, -12), cat: '재료비', title: '염색약·펌제 보충', amount: 320000 },
    { id: uid('x'), date: addDays(t, -7), cat: '홍보비', title: '인스타그램 광고', amount: 150000 },
    { id: uid('x'), date: addDays(t, -2), cat: '인건비', title: '김하늘 디자이너 주급', amount: 450000 },
    { id: uid('x'), date: addDays(t, -1), cat: '기타', title: '소모품 (타월·장갑)', amount: 48000 },
  ];
  DB.inventory = [
    { id: uid('n'), name: '펌약 (1제)', qty: 8, unit: '개', min: 5, price: 12000 },
    { id: uid('n'), name: '염색약 (애쉬 베이지)', qty: 3, unit: '개', min: 5, price: 8000 },
    { id: uid('n'), name: '수분 클리닉 앰플', qty: 12, unit: '개', min: 6, price: 15000 },
    { id: uid('n'), name: '샴푸 1L', qty: 2, unit: '병', min: 3, price: 28000 },
    { id: uid('n'), name: '타월', qty: 20, unit: '장', min: 10, price: 3000 },
  ];
  DB.products = [
    { id: uid('pr'), name: '헤어 오일', price: 28000 },
    { id: uid('pr'), name: '데미지 앰플', price: 18000 },
    { id: uid('pr'), name: '두피 토닉', price: 32000 },
  ];
  DB.passes = [
    { id: 'ps1', name: '클리닉 5회권', sessions: 5, price: 200000, validDays: 90 },
    { id: 'ps2', name: '커트 6회권', sessions: 6, price: 180000, validDays: 180 },
  ];
  DB.customerPasses = [
    { id: 'cps1', customerId: cid(1), passId: 'ps1', name: '클리닉 5회권', total: 5, remaining: 3, soldAt: addDays(t, -20), expires: addDays(t, -20 + 90) },
    { id: 'cps2', customerId: cid(0), passId: 'ps2', name: '커트 6회권', total: 6, remaining: 4, soldAt: addDays(t, -30), expires: addDays(t, -30 + 180) },
  ];
  DB.docs = [
    { id: uid('d'), name: '사업자등록증', cat: '사업자등록증', date: addDays(t, -60), memo: '2024년 발급본' },
    { id: uid('d'), name: '미용업 신고증', cat: '사업자등록증', date: addDays(t, -60), memo: '' },
    { id: uid('d'), name: '화재보험 증권', cat: '보험', date: addDays(t, -30), memo: '만기 1년' },
  ];
  DB.branches = [{ id: uid('br'), name: '위어스 성수점', owner: '김하늘', phone: '02-1234-5678', memo: '주 6일 영업' }];
  Object.assign(DB.checklist, { services: true, shop: true, hours: true, online: true, booking: true, sale: true });
  // 상담톡 (샘플 대화 3곳)
  const now = Date.now();
  DB.chats = [
    { id: 'ch1', customerId: cid(0), name: cname(0), memo: custs[0].memo, unread: 2, messages: [
      { id: 'm1', from: 'me', type: 'text', text: '민지님, 지난번 레이어드 컷 잘 어울렸어요! 다음에 뿌리염색 할 때 보여 주세요.', time: '어제 오후 3:10', at: now - 86400000 * 1 },
      { id: 'm2', from: 'cust', type: 'text', text: '원장님, 다음 주 화요일 오후에 뿌리염색 가능할까요?', time: '오전 8:12', at: now - 3600000 * 2 },
      { id: 'm3', from: 'cust', type: 'text', text: '가격은 그대로예요?', time: '오전 8:15', at: now - 3600000 },
    ] },
    { id: 'ch2', customerId: cid(4), name: cname(4), memo: custs[4].memo, unread: 1, messages: [
      { id: 'm4', from: 'cust', type: 'text', text: '안녕하세요! 지난번보다 조금만 짧게 잘라 주실 수 있을까요?', time: '어제 오후 7:40', at: now - 86400000 },
    ] },
    { id: 'ch3', customerId: cid(2), name: cname(2), memo: custs[2].memo, unread: 0, messages: [
      { id: 'm5', from: 'me', type: 'text', text: '준호님, 옆미리 다운펌 하고 한 달쯤 지나서 한 번 더 와 주세요.', time: '3일 전 오후 1:20', at: now - 86400000 * 3 },
      { id: 'm6', from: 'cust', type: 'text', text: '네 이번 주 금요일 저녁에 갈게요!', time: '3일 전 오후 1:35', at: now - 86400000 * 3 },
    ] },
  ];
  DB.builtinSample = true;
  save();
}

/* ── 상태와 라우터 ─────────────────────────────────────── */
const S = {
  tab: 'home', sub: null, params: {},
  custQ: '', custGrade: 'all', custSort: 'recent',
  bkMode: 'day', bkDate: todayStr(), bkFilter: 'all', bkQ: '',
  statsRange: '7d',
  payTab: 'service',
  pickerQ: '', pickerFor: null,
  expMonth: monthKey(todayStr()),
  couponFilter: 'all',
  reviewStars: 0,
};
const TABS = {};
const PAGES = {};
const ACT = {};
const CHG = {};
const INP = {};

const POS = {
  customerId: null, walkin: false, cart: [], discount: { type: 'amount', value: 0, on: false },
  gradeDisc: true, pointsUsed: 0, couponIssueId: null, method: 'card', fromBooking: null, note: '',
};
function resetPOS() {
  Object.assign(POS, { customerId: null, walkin: false, cart: [], discount: { type: 'amount', value: 0, on: false }, gradeDisc: true, pointsUsed: 0, couponIssueId: null, method: 'card', fromBooking: null, note: '' });
}

/* ── 토스트 · 시트 · 복사 ──────────────────────────────── */
let toastT = null;
function toast(msg) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 2300);
}
let sheetSubmit = null;
function openSheet(title, body, onSubmit) {
  sheetSubmit = onSubmit || null;
  const dlg = $('#dlg');
  $('#sheet').innerHTML = `<div class="sh-head"><h2>${esc(title)}</h2><button class="ib" type="button" data-act="sheet-close" aria-label="닫기">${icon('x')}</button></div>${body}`;
  if (!dlg.open) dlg.showModal();
  $('#sheet').scrollTop = 0;
}
function closeSheet() { const d = $('#dlg'); if (d.open) d.close(); sheetSubmit = null; }
function refreshSheet() {
  if (!$('#dlg').open) return;
  const st = $('#sheet').scrollTop;
  $('#sheet').innerHTML = __sheetHtml || $('#sheet').innerHTML;
  $('#sheet').scrollTop = st;
}
let __sheetHtml = '';
async function copyText(text, okMsg = '복사했어요') {
  try {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); toast(okMsg); return true; }
  } catch (_) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta);
    ta.select(); document.execCommand('copy'); ta.remove(); toast(okMsg); return true;
  } catch (_) { toast('복사하지 못했어요'); return false; }
}

/* ── 그리기 ────────────────────────────────────────────── */
let prevOverKey = null;
function draw(anim = false) {
  const bs = $('#baseScroll'), os = $('#overScroll');
  const bkey = S.tab;
  const okey = S.sub ? S.sub + '|' + JSON.stringify(S.params || {}) : '';
  const bTop = bs.dataset.key === bkey ? bs.scrollTop : 0;
  const oTop = os.dataset.key === okey ? os.scrollTop : 0;

  bs.dataset.key = bkey;
  bs.innerHTML = TABS[S.tab] ? TABS[S.tab]() : '';
  bs.scrollTop = bTop;

  const over = $('#over');
  if (S.sub && PAGES[S.sub]) {
    const pg = PAGES[S.sub];
    os.dataset.key = okey;
    $('#overBar').innerHTML = `
      <button class="ib back l" data-act="back" aria-label="뒤로">${icon('back')}</button>
      <h1>${esc(pg.title(S.params) || '')}</h1>
      ${pg.right ? pg.right(S.params) : ''}`;
    os.innerHTML = pg.render(S.params || {});
    os.scrollTop = oTop;
    over.hidden = false;
    if (anim && prevOverKey !== okey) { over.classList.remove('in'); void over.offsetWidth; over.classList.add('in'); }
    prevOverKey = okey;
    if (pg.after) pg.after(S.params || {});
  } else {
    over.hidden = true; over.classList.remove('in'); prevOverKey = null;
  }
  drawTabbar();
  if (typeof SRV !== 'undefined') SRV.tick();
}

function drawTabbar() {
  const tb = $('#tabbar');
  const todayBk = DB.bookings.filter(b => b.date === todayStr() && b.status === 'pending').length;
  const unread = unreadChats();
  tb.innerHTML = [
    ['home', '오늘', 'home', 0],
    ['chat', '대화', 'chat', unread],
    ['cust', '고객', 'users', 0],
    ['book', '예약', 'cal', todayBk],
    ['more', '더보기', 'grid', 0],
  ].map(([id, label, ic, n]) => `
    <button type="button" data-act="tab" data-tab="${id}" ${S.tab === id || (id === 'home' && S.tab === 'pay') ? 'aria-current="page"' : ''}>
      <span class="tb-ic">${icon(ic)}${n ? `<span class="dot">${n}</span>` : ''}</span><span>${label}</span>
    </button>`).join('');
}

function nav(push = true) {
  if (push) history.pushState({ tab: S.tab, sub: S.sub, params: S.params || {} }, '');
  draw(true);
}
function goTab(tab) {
  if (S.tab === tab && !S.sub) { $('#baseScroll').scrollTo({ top: 0, behavior: 'smooth' }); return; }
  S.tab = tab; S.sub = null; S.params = {};
  nav(true);
}
function openSub(name, params = {}) {
  if (!PAGES[name]) return;
  S.sub = name; S.params = params;
  nav(true);
  $('#overScroll').scrollTop = 0;
}
function backSub() {
  if (history.state && history.state.sub) history.back();
  else { S.sub = null; S.params = {}; draw(true); }
}

window.addEventListener('popstate', ev => {
  const st = ev.state;
  if (st && st.tab) { S.tab = st.tab; S.sub = st.sub || null; S.params = st.params || {}; }
  else { S.tab = 'home'; S.sub = null; S.params = {}; }
  draw(false);
});

/* ── 위임 이벤트 ──────────────────────────────────────── */
ACT['tab'] = el => goTab(el.dataset.tab);
ACT['back'] = () => backSub();
ACT['sheet-close'] = () => closeSheet();
ACT.toast = el => toast(el.dataset.msg || '');
ACT['gate-pick'] = el => { gatePick = el.dataset.id; pinBuf = ''; pinErr = ''; showGate(); };
ACT['gate-back'] = () => { gatePick = null; pinBuf = ''; pinErr = ''; showGate(); };
ACT['pin-key'] = el => {
  const k = el.dataset.k;
  if (k === 'clear') pinBuf = '';
  else if (k === 'back') pinBuf = pinBuf.slice(0, -1);
  else if (pinBuf.length < 4) pinBuf += k;
  pinErr = '';
  if (pinBuf.length === 4) { showGate(); setTimeout(tryUnlock, 120); return; }
  showGate();
};
ACT['gate-add'] = () => {
  openSheet('새 선생님 등록', `<p class="lead">이 기기에서 이 선생님만의 수첩을 따로 만듭니다.</p>
    <form id="shf" novalidate>
      <label class="f"><span>이름</span><input name="name" placeholder="예) 이지은"></label>
      <div class="two">
        <label class="f"><span>직함</span><input name="role" value="디자이너"></label>
        <label class="f"><span>매장 이름</span><input name="shop" placeholder="예) 지은 헤어"></label>
      </div>
      <div class="two">
        <label class="f"><span>4자리 비밀번호</span><input name="pin" inputmode="numeric" maxlength="4" placeholder="0000"></label>
        <label class="f"><span>한 번 더</span><input name="pin2" inputmode="numeric" maxlength="4" placeholder="0000"></label>
      </div>
      <div class="ft"><button type="button" class="btn" data-act="sheet-close">취소</button><button type="submit" class="btn main">만들기</button></div>
    </form>`, fd => {
    const name = String(fd.get('name') || '').trim();
    const pin = String(fd.get('pin') || '').trim(), pin2 = String(fd.get('pin2') || '').trim();
    if (!name) { toast('이름을 넣어 주세요'); return false; }
    if (!/^\d{4}$/.test(pin)) { toast('비밀번호는 숫자 4자리로 넣어 주세요'); return false; }
    if (pin !== pin2) { toast('비밀번호가 서로 달라요'); return false; }
    const list = getDesigners();
    const d = { id: uid('d'), name, role: String(fd.get('role') || '디자이너').trim() || '디자이너', shop: String(fd.get('shop') || '').trim() || (name + '님의 샵'), pin, sample: false };
    list.push(d); saveDesigners(list);
    closeSheet(); toast('선생님을 등록했어요');
    gatePick = d.id; openDesigner(d.id);
  });
};
ACT['lock'] = () => lockApp();
ACT['switch-designer'] = () => lockApp();
ACT['go-home'] = () => goTab('home');

let pdTimer = null;
document.addEventListener('pointerdown', ev => {
  const el = ev.target.closest('button, a, summary, [role="button"], .chip, .tap');
  if (!el || el.disabled) return;
  el.classList.add('pd');
  clearTimeout(pdTimer);
  pdTimer = setTimeout(() => document.querySelectorAll('.pd').forEach(x => x.classList.remove('pd')), 500);
  if (ev.pointerType !== 'mouse') {
    const fn = el.closest('[data-haptic]');
    haptic(fn ? fn.dataset.haptic : 'tap');
  }
}, { passive: true });
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, () => {
  document.querySelectorAll('.pd').forEach(x => x.classList.remove('pd'));
}, true));

document.addEventListener('click', ev => {
  const dlg = $('#dlg');
  if (ev.target === dlg) { closeSheet(); return; }
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act];
  if (fn) { ev.preventDefault(); fn(el, ev); }
}, false);

document.addEventListener('submit', ev => {
  if (ev.target.id !== 'shf') return;
  ev.preventDefault();
  if (!sheetSubmit) { closeSheet(); return; }
  const fd = new FormData(ev.target);
  const ret = sheetSubmit(fd, ev.target);
  if (ret !== false) closeSheet();
});

document.addEventListener('change', ev => {
  const el = ev.target.closest('[data-chg]');
  if (el && CHG[el.dataset.chg]) CHG[el.dataset.chg](el, ev);
});
document.addEventListener('input', ev => {
  const el = ev.target.closest('[data-inp]');
  if (el && INP[el.dataset.inp]) INP[el.dataset.inp](el, ev);
});

/* ── 서비스워커 ───────────────────────────────────────── */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}

/* ── 부팅 ──────────────────────────────────────────────── */
/* ── 첫 화면: 선생님 고르기 · 4자리 PIN ─────────────────── */
let gatePick = null, pinBuf = '', pinErr = '';
function showGate() {
  const g = $('#gate'); if (!g) return;
  g.hidden = false;
  const list = getDesigners();
  if (!gatePick) {
    g.innerHTML = `<div class="gate">
      <div class="gate-top">${chari(72, 'idle')}<h1>위어스 살롱 수첩</h1><p>선생님을 고르면 내 손님 수첩이 열려요</p></div>
      <div class="gate-list">
        ${list.map(d => `<button class="gate-des" data-act="gate-pick" data-id="${e(d.id)}">
          <span class="gate-av">${initialOf(d.name)}</span>
          <span class="w"><b>${e(d.name)}</b><p>${e(d.role || '디자이너')}${d.shop ? ' · ' + e(d.shop) : ''}</p></span>
          ${icon('chev', 'chev')}
        </button>`).join('')}
      </div>
      <button class="btn line full" data-act="gate-add">${icon('plus')}새 선생님 등록</button>
      <p class="gate-note">선생님마다 4자리 비밀번호가 따로 있어요.<br>고객·예약·상담 기록은 선생님끼리 섞이지 않아요.</p>
      <p class="gate-note">샘플: 정성군 7778 · 김하늘 1111<br>서버에 연결하면 여러 기기에서도 같은 데이터를 봅니다.</p>
    </div>`;
    return;
  }
  const d = list.find(x => x.id === gatePick);
  if (!d) { gatePick = null; return showGate(); }
  g.innerHTML = `<div class="gate">
    <div class="gate-top">${chari(64, 'idle')}<h1>${e(d.name)}</h1><p>${e(d.role || '디자이너')} · 비밀번호 4자리를 눌러 주세요</p></div>
    <div class="pin-dots">${[0, 1, 2, 3].map(i => `<i class="${pinBuf.length > i ? 'on' : ''}"></i>`).join('')}</div>
    <p class="pin-err" id="pinErr">${pinErr ? e(pinErr) : ''}</p>
    <div class="pin-pad">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="pin-key" data-k="${n}">${n}</button>`).join('')}
      <button class="sub" data-act="pin-key" data-k="clear">지움</button>
      <button data-act="pin-key" data-k="0">0</button>
      <button class="sub" data-act="pin-key" data-k="back">←</button>
    </div>
    <button class="btn line full" style="margin-top:18px" data-act="gate-back">다른 선생님 고르기</button>
  </div>`;
}
function tryUnlock() {
  const d = getDesigners().find(x => x.id === gatePick);
  if (!d) return;
  if (pinBuf === String(d.pin)) {
    pinBuf = ''; pinErr = '';
    try { localStorage.setItem(SESSION_KEY, d.id); } catch (_) {}
    openDesigner(d.id);
  } else {
    pinErr = '비밀번호가 맞지 않아요. 다시 눌러 주세요.';
    pinBuf = ''; haptic('error');
    showGate();
  }
}
function openDesigner(id, first = false) {
  const list = getDesigners();
  const d = list.find(x => x.id === id);
  if (!d) { gatePick = null; return showGate(); }
  CUR = d; gatePick = null; pinBuf = ''; pinErr = '';
  const existing = localStorage.getItem(dbKey(id));
  DB = loadDB(id);
  // 샘플 선생님을 처음 열면 바로 체험할 수 있게 예시 손님을 채워 둔다
  if (!existing && d.sample && !(typeof SRV !== 'undefined' && SRV.on())) {
    loadSample();
    const nameMap = id === 'd_haneul' ? '하늘 헤어' : '성균 정님의 샵';
    DB.shop.name = nameMap; DB.shop.owner = d.name; save();
  }
  if (typeof SRV !== 'undefined') SRV.afterOpen();
  const gate = $('#gate'); if (gate) gate.hidden = true;
  applyPrefs();
  if (!history.state) history.replaceState({ tab: 'home', sub: null, params: {} }, '');
  S.tab = 'home'; S.sub = null; S.params = {};
  prevOverKey = null;
  draw(false);
  if (first) setTimeout(() => { const b = $('#boot'); if (b) { b.classList.add('off'); setTimeout(() => b.remove(), 500); } }, 300);
}
function lockApp() {
  if (typeof SRV !== 'undefined') SRV.onLock();
  try { localStorage.removeItem(SESSION_KEY); } catch (_) {}
  CUR = null; DB = null; S.sub = null; S.tab = 'home'; gatePick = null; pinBuf = ''; pinErr = '';
  showGate();
}

function boot() {
  const b = $('#boot');
  if (b) {
    b.insertAdjacentHTML('afterbegin', chari(84, 'idle'));
    setTimeout(() => b.classList.add('off'), 380);
    setTimeout(() => b.remove(), 900);
  }
  let sid = null;
  try { sid = localStorage.getItem(SESSION_KEY); } catch (_) {}
  if (sid && getDesigners().some(d => d.id === sid)) { openDesigner(sid, true); }
  else { showGate(); if (b) setTimeout(() => { b.classList.add('off'); setTimeout(() => b.remove(), 500); }, 380); }
}
document.addEventListener('DOMContentLoaded', boot);
