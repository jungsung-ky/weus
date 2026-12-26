/* ═══════════════════════════════════════════════════════════
   위어스 살롱 수첩 v6 · 서버(weus-salon-api) 연동 (SRV)
   서버 설정이 없으면 fetch 요청 0건 · 로컬 모드 100% 보존
   ═══════════════════════════════════════════════════════════ */
'use strict';

const SRV = (() => {
  const META_SYNC_KEYS = [
    'shop', 'hours', 'online', 'plan', 'checklist', 'referrer',
    'services', 'serviceCats', 'products', 'expenses', 'inventory',
    'coupons', 'issued', 'staff', 'grades', 'points', 'docs',
    'branches', 'feedback', 'reviews', 'naver', 'alimtalk', 'callerId'
  ];

  let _snap = null;
  let _applying = false;
  let _pushTimer = null;
  let _pushing = false;
  let _pushPending = false;
  let _retryTimer = null;
  let _pullTimer = null;
  let _pulling = false;
  let _pollTimer = null;
  let _pollRoomId = null;
  let _polling = false;
  let _pollAfter = {};
  let _offline = false;
  let _lastErr = '';
  let _lastUrlInput = '';

  function cleanUrl(u) {
    return String(u || '').trim().replace(/\/+$/, '');
  }

  function key(localId) {
    const id = localId || (typeof CUR !== 'undefined' && CUR ? CUR.id : '');
    return 'weus_v6_srv_' + id;
  }

  function get(localId) {
    const id = localId || (typeof CUR !== 'undefined' && CUR ? CUR.id : '');
    if (!id) return null;
    try {
      const raw = localStorage.getItem(key(id));
      if (!raw) return null;
      const obj = JSON.parse(raw);
      return obj && typeof obj === 'object' ? obj : null;
    } catch (_) {
      return null;
    }
  }

  function set(localId, cfg) {
    const id = localId || (typeof CUR !== 'undefined' && CUR ? CUR.id : '');
    if (!id || !cfg) return;
    const norm = {
      url: cleanUrl(cfg.url),
      token: String(cfg.token || ''),
      sessionId: String(cfg.sessionId || ''),
      trusted: cfg.trusted !== false,
      designerId: String(cfg.designerId || ''),
      designerName: String(cfg.designerName || ''),
      handle: String(cfg.handle || ''),
      since: Number(cfg.since) || 0,
      lastSyncAt: Number(cfg.lastSyncAt) || 0
    };
    if (norm.url) _lastUrlInput = norm.url;
    try {
      localStorage.setItem(key(id), JSON.stringify(norm));
    } catch (_) {}
  }

  function clear(localId) {
    const id = localId || (typeof CUR !== 'undefined' && CUR ? CUR.id : '');
    if (!id) return;
    try {
      localStorage.removeItem(key(id));
    } catch (_) {}
  }

  function on() {
    if (typeof CUR === 'undefined' || !CUR || !CUR.id) return false;
    const cfg = get(CUR.id);
    return !!(cfg && cfg.url && cfg.token);
  }

  function lastUrl() {
    const cfg = get();
    if (cfg && cfg.url) return cfg.url;
    return _lastUrlInput || '';
  }

  function host(urlOpt) {
    const u = cleanUrl(urlOpt || (get() && get().url) || '');
    if (!u) return '';
    try {
      return new URL(u).host;
    } catch (_) {
      return u.replace(/^https?:\/\//i, '');
    }
  }

  function agoSync(ms) {
    if (!ms) return '아직 없음';
    const diffSec = Math.max(0, Math.floor((Date.now() - Number(ms)) / 1000));
    if (diffSec < 15) return '방금 전';
    if (diffSec < 60) return diffSec + '초 전';
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return mins + '분 전';
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + '시간 전';
    return Math.floor(hrs / 24) + '일 전';
  }

  function statusLine() {
    if (!on()) return '지금은 이 기기에만 저장돼요';
    const cfg = get();
    const h = host(cfg.url);
    if (_offline) return `오프라인 · 다시 시도 예정 · ${h}`;
    return `서버에 연결됨 · ${h} · 마지막 동기화 ${agoSync(cfg.lastSyncAt)}`;
  }

  function isOffline() {
    return _offline;
  }

  function deviceName() {
    try {
      const ua = navigator.userAgent || '';
      if (/iPhone/i.test(ua)) return 'iPhone';
      if (/iPad/i.test(ua)) return 'iPad';
      if (/Android/i.test(ua)) return 'Android';
      if (/Mac/i.test(ua)) return 'Mac';
      if (/Win/i.test(ua)) return 'Windows PC';
      return (navigator.platform || 'Web').slice(0, 40);
    } catch (_) {
      return 'Web';
    }
  }

  function saveLocal() {
    if (typeof CUR === 'undefined' || !CUR || typeof DB === 'undefined' || !DB) return;
    const prev = _applying;
    _applying = true;
    try {
      persist();
    } finally {
      _applying = prev;
    }
  }

  async function rawFetch(baseUrl, method, path, body, token, opts) {
    const base = cleanUrl(baseUrl);
    if (!base) throw new Error('서버 주소를 넣어 주세요.');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    let res;
    try {
      res = await fetch(base + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch (netErr) {
      const e = new Error('서버에 닿지 않아요. 인터넷 연결이나 서버 주소를 확인해 주세요.');
      e.isNetwork = true;
      throw e;
    }
    const text = res.status === 204 ? '' : await res.text();
    let data = {};
    if (text) {
      try { data = JSON.parse(text); }
      catch (_) { data = {}; }
    }
    if (!res.ok) {
      const errObj = (data && data.error) || {};
      let msg = errObj.message || ('서버 요청에 실패했어요 (' + res.status + ')');
      if (errObj.code === 'login_failed' && errObj.details && typeof errObj.details.remaining === 'number') {
        msg = `${msg} (남은 시도 ${errObj.details.remaining}회)`;
      }
      const err = new Error(msg);
      err.status = res.status;
      err.code = errObj.code || '';
      err.details = errObj.details;
      if (res.status === 401 && token && !(opts && opts.noExpire) && err.code !== 'invalid_current_pin') {
        const cfg = get();
        if (cfg && cfg.token) {
          cfg.token = '';
          set(CUR.id, cfg);
        }
        stopTimers();
        toast('서버 로그인이 만료됐어요. 설정에서 다시 연결해 주세요.');
        if (typeof draw === 'function') draw(false);
      }
      throw err;
    }
    return data;
  }

  async function api(method, path, body, opts) {
    const cfg = get();
    if (!cfg || !cfg.url || !cfg.token) throw new Error('서버에 연결되어 있지 않아요.');
    return rawFetch(cfg.url, method, path, body, cfg.token, opts);
  }

  async function health(url) {
    const u = cleanUrl(url);
    _lastUrlInput = u;
    return rawFetch(u, 'GET', '/api/health', undefined, null, { noExpire: true });
  }

  async function designers(url) {
    const u = cleanUrl(url);
    _lastUrlInput = u;
    const data = await rawFetch(u, 'GET', '/api/auth/designers', undefined, null, { noExpire: true });
    return Array.isArray(data.designers) ? data.designers : [];
  }

  async function login(url, designerId, pin, trust) {
    const u = cleanUrl(url);
    _lastUrlInput = u;
    const data = await rawFetch(u, 'POST', '/api/auth/login', {
      designerId: String(designerId || '').trim(),
      pin: String(pin || '').trim(),
      trust: !!trust,
      deviceName: deviceName()
    }, null, { noExpire: true });
    set(CUR.id, {
      url: u,
      token: data.token,
      sessionId: data.sessionId || '',
      trusted: !!data.trusted,
      designerId: data.designer && data.designer.id,
      designerName: data.designer && data.designer.name,
      handle: (data.designer && data.designer.handle) || '',
      since: 0,
      lastSyncAt: 0
    });
    _offline = false;
    _lastErr = '';
    return data;
  }

  async function register(url, info) {
    const u = cleanUrl(url);
    _lastUrlInput = u;
    const data = await rawFetch(u, 'POST', '/api/auth/register', {
      name: String(info.name || '').trim(),
      role: String(info.role || '디자이너').trim() || '디자이너',
      shopName: String(info.shopName || '').trim(),
      pin: String(info.pin || '').trim(),
      handle: info.handle ? String(info.handle).trim() : undefined,
      trust: info.trust !== false,
      deviceName: deviceName()
    }, null, { noExpire: true });
    set(CUR.id, {
      url: u,
      token: data.token,
      sessionId: data.sessionId || '',
      trusted: !!data.trusted,
      designerId: data.designer && data.designer.id,
      designerName: data.designer && data.designer.name,
      handle: (data.designer && data.designer.handle) || '',
      since: 0,
      lastSyncAt: 0
    });
    _offline = false;
    _lastErr = '';
    return data;
  }

  async function disconnect() {
    if (on()) {
      try { await api('POST', '/api/auth/logout', {}, { noExpire: true }); }
      catch (_) {}
    }
    stopTimers();
    if (typeof CUR !== 'undefined' && CUR) clear(CUR.id);
    _snap = null;
    _offline = false;
    _lastErr = '';
    if (typeof draw === 'function') draw(false);
  }

  /* ── 정규화 빌더 (스냅샷 비교 · PUT 본문 겸용) ─────────── */
  function localIso19(atRaw, fallbackDate) {
    const s = String(atRaw || '').trim();
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(s)) return s;
    if (s) {
      const d = new Date(s);
      if (!isNaN(d.getTime())) {
        return `${ymd(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
      }
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return s.slice(0, 19);
    }
    return (fallbackDate || todayStr()) + 'T00:00:00';
  }

  function custBody(c) {
    return {
      name: String(c.name || '').trim(),
      phone: String(c.phone || '').trim(),
      channel: String(c.channel || ''),
      memo: String(c.memo || ''),
      recipe: String(c.recipe || ''),
      allergy: String(c.allergy || ''),
      tags: Array.isArray(c.tags) ? c.tags.map(t => String(t || '').trim()).filter(Boolean) : [],
      nextContact: c.nextContact || null,
      gradeManual: c.gradeManual || null,
      points: Math.round(Number(c.points) || 0),
      familyGroup: c.familyGroup || null,
      createdAt: Number.isFinite(Number(c.createdAt)) ? Math.round(Number(c.createdAt)) : null
    };
  }

  function photoToken(val) {
    if (!val || typeof val !== 'string') return '';
    if (val.startsWith('data:')) return 'data:' + val.length + ':' + val.slice(0, 64) + ':' + val.slice(-32);
    return '@srv';
  }

  function photoSnapOf(c) {
    const p = (c && c.photos) || {};
    return JSON.stringify({ b: photoToken(p.before), a: photoToken(p.after) });
  }

  function bookingBody(b) {
    const stOk = ['pending', 'done', 'canceled', 'no_show'];
    const srcOk = ['app', 'guest', 'naver_paste', 'naver_api', 'partner'];
    const linkedCust = b.customerId && typeof custById === 'function' ? custById(b.customerId) : null;
    const status = stOk.includes(b.status) ? b.status : 'pending';
    const source = srcOk.includes(b.source) ? b.source : (b.channel === '네이버' ? 'naver_paste' : 'app');
    return {
      date: b.date || null,
      time: b.time || null,
      customerId: b.customerId || null,
      customerName: String(b.customerName || (linkedCust && linkedCust.name) || '').trim(),
      customerPhone: String(b.customerPhone || (linkedCust && linkedCust.phone) || '').trim(),
      serviceId: b.serviceId || null,
      serviceName: String(b.serviceName || ''),
      price: Math.round(Number(b.price) || 0),
      staffId: b.staffId || null,
      status,
      memo: String(b.memo || ''),
      channel: String(b.channel || '매장') || '매장',
      source,
      createdAt: Number.isFinite(Number(b.createdAt)) ? Math.round(Number(b.createdAt)) : null
    };
  }

  function visitBody(p) {
    const at = localIso19(p.at, p.date);
    const date = p.date || at.slice(0, 10);
    return {
      customerId: p.customerId || null,
      customerName: String(p.customerName || ''),
      at,
      date,
      items: Array.isArray(p.items) ? p.items : [],
      gross: Math.round(Number(p.gross) || 0),
      discount: Math.round(Number(p.discount) || 0),
      pointsUsed: Math.round(Number(p.pointsUsed) || 0),
      couponIssueId: p.couponIssueId || null,
      total: Math.round(Number(p.total != null ? p.total : p.gross) || 0),
      method: String(p.method || 'card') || 'card',
      pointsEarned: Math.round(Number(p.pointsEarned) || 0),
      bookingId: p.bookingId || null,
      passUse: Array.isArray(p.passUse) ? p.passUse : [],
      refunded: !!p.refunded,
      note: String(p.note || ''),
      createdAt: Number.isFinite(Number(p.createdAt)) ? Math.round(Number(p.createdAt)) : null
    };
  }

  function passBody(cp) {
    const pid = cp.productId || cp.passId || null;
    const prod = pid && typeof passById === 'function' ? passById(pid) : null;
    const total = Math.max(1, Math.round(Number(cp.total != null ? cp.total : (prod && prod.sessions) || 1)));
    const remaining = Math.max(0, Math.min(total, Math.round(Number(cp.remaining != null ? cp.remaining : total))));
    const stOk = ['active', 'used_up', 'expired', 'refunded'];
    return {
      customerId: String(cp.customerId || '').trim(),
      productId: pid,
      name: String(cp.name || (prod && prod.name) || '정액권').trim(),
      total,
      remaining,
      price: Math.round(Number(cp.price != null ? cp.price : (prod && prod.price) || 0)),
      familyGroup: cp.familyGroup || null,
      soldAt: cp.soldAt || null,
      expires: cp.expires || null,
      status: stOk.includes(cp.status) ? cp.status : (remaining > 0 ? 'active' : 'used_up'),
      memo: String(cp.memo || ''),
      createdAt: Number.isFinite(Number(cp.createdAt)) ? Math.round(Number(cp.createdAt)) : null
    };
  }

  function chatRoomBody(ch) {
    return {
      customerId: ch.customerId || null,
      name: String(ch.name || '손님').trim() || '손님',
      memo: String(ch.memo || '')
    };
  }

  function metaBody() {
    if (!DB) return {};
    const m = {};
    META_SYNC_KEYS.forEach(k => {
      if (DB[k] !== undefined) m[k] = DB[k];
    });
    m.passProducts = Array.isArray(DB.passes) ? DB.passes : [];
    return m;
  }

  function snapshot(opts) {
    if (!DB) { _snap = null; return null; }
    const skipUnsent = !!(opts && opts.skipUnsent);
    const s = {
      customers: {},
      photos: {},
      bookings: {},
      payments: {},
      customerPasses: {},
      chats: {},
      messages: {},
      meta: JSON.stringify(metaBody())
    };
    (DB.customers || []).forEach(c => {
      if (!c || !c.id) return;
      s.customers[c.id] = JSON.stringify(custBody(c));
      if (skipUnsent && c.photos && ((typeof c.photos.before === 'string' && c.photos.before.startsWith('data:')) || (typeof c.photos.after === 'string' && c.photos.after.startsWith('data:')))) {
        s.photos[c.id] = JSON.stringify({ b: '', a: '' });
      } else {
        s.photos[c.id] = photoSnapOf(c);
      }
    });
    (DB.bookings || []).forEach(b => {
      if (!b || !b.id || b._naverPending) return;
      s.bookings[b.id] = JSON.stringify(bookingBody(b));
    });
    (DB.payments || []).forEach(p => {
      if (!p || !p.id) return;
      s.payments[p.id] = JSON.stringify(visitBody(p));
    });
    (DB.customerPasses || []).forEach(cp => {
      if (!cp || !cp.id) return;
      if (cp.productId && !cp.passId) cp.passId = cp.productId;
      s.customerPasses[cp.id] = JSON.stringify(passBody(cp));
    });
    (DB.chats || []).forEach(ch => {
      if (!ch || !ch.id) return;
      s.chats[ch.id] = JSON.stringify(chatRoomBody(ch));
      let maxSrvAt = _pollAfter[ch.id] || 0;
      (ch.messages || []).forEach(m => {
        if (!m || !m.id) return;
        if (m.from === 'me') {
          if (skipUnsent && (m._st === 'sending' || m._st === 'failed')) return;
          s.messages[m.id] = '1';
          if (m.srvId) s.messages[m.srvId] = '1';
          if (m.clientMsgId) s.messages[m.clientMsgId] = '1';
        }
        if ((m.srvId || m.from === 'cust') && Number(m.at) > maxSrvAt) maxSrvAt = Number(m.at);
      });
      if (maxSrvAt > 0) _pollAfter[ch.id] = maxSrvAt;
    });
    _snap = s;
    return s;
  }

  function hasSnap() {
    return !!_snap;
  }

  function relinkBookingPayments() {
    if (!DB) return;
    const byBk = {};
    (DB.payments || []).forEach(p => {
      if (p && p.bookingId && !p.refunded) byBk[p.bookingId] = p.id;
    });
    (DB.bookings || []).forEach(b => {
      if (b && !b.paymentId && byBk[b.id]) b.paymentId = byBk[b.id];
    });
    (DB.customerPasses || []).forEach(cp => {
      if (cp && cp.productId && !cp.passId) cp.passId = cp.productId;
    });
  }

  /* ── 전체 받기 (bootstrap) · 이전 (migrate) · 증분 받기 (pull) ── */
  function applyBootstrap(data) {
    const localSettings = (DB && DB.settings) ? Object.assign({}, DB.settings) : null;
    const clean = Object.assign({}, data);
    const srvInfo = clean._server || {};
    delete clean._server;
    const merged = normalizeDB(clean);
    if (localSettings) merged.settings = Object.assign(merged.settings, localSettings);

    // 서버에서 온 메시지·정액권 필드 보강
    _pollAfter = {};
    (merged.chats || []).forEach(ch => {
      let maxAt = 0;
      (ch.messages || []).forEach(m => {
        if (m.from === 'me') {
          m.srvId = m.id;
          m._st = 'sent';
        }
        if (Number(m.at) > maxAt) maxAt = Number(m.at);
      });
      _pollAfter[ch.id] = maxAt;
    });

    DB = merged;
    relinkBookingPayments();
    applyPrefs();
    saveLocal();

    const cfg = get();
    if (cfg) {
      cfg.since = Number(srvInfo.serverTime) || Date.now();
      cfg.lastSyncAt = Date.now();
      if (srvInfo.designer && srvInfo.designer.name) cfg.designerName = srvInfo.designer.name;
      set(CUR.id, cfg);
    }
    _offline = false;
    _lastErr = '';
    snapshot();
    ensurePullTimer();
  }

  async function bootstrap() {
    const data = await api('GET', '/api/bootstrap');
    applyBootstrap(data);
    return data;
  }

  async function migrate(sourceDb) {
    const payloadDb = sourceDb || DB;
    const res = await api('POST', '/api/migrate', { db: payloadDb, mode: 'merge' });
    const c = res.counts || {};
    toast(`서버로 손님 ${c.customers || 0}명 · 결제 ${c.visits || 0}건 · 예약 ${c.bookings || 0}건 올렸어요`);
    await bootstrap();
    if (typeof draw === 'function') draw(false);
    return res;
  }

  function mergeArrayById(arr, incoming, onItem) {
    const list = Array.isArray(arr) ? arr : [];
    (incoming || []).forEach(item => {
      if (!item || !item.id) return;
      const idx = list.findIndex(x => x && x.id === item.id);
      if (item.deletedAt) {
        if (idx >= 0) list.splice(idx, 1);
        return;
      }
      const prev = idx >= 0 ? list[idx] : null;
      const next = onItem ? onItem(item, prev) : item;
      if (idx >= 0) list[idx] = next;
      else list.push(next);
    });
    return list;
  }

  function mergeIncomingMessage(ch, sm) {
    if (!ch || !sm) return { addedGuest: false, changed: false };
    ch.messages = Array.isArray(ch.messages) ? ch.messages : [];
    const idx = ch.messages.findIndex(x =>
      x && (
        x.id === sm.id ||
        (x.srvId && x.srvId === sm.id) ||
        (sm.clientMsgId && (x.id === sm.clientMsgId || x.clientMsgId === sm.clientMsgId))
      )
    );
    if (sm.deletedAt) {
      if (idx >= 0) { ch.messages.splice(idx, 1); return { addedGuest: false, changed: true }; }
      return { addedGuest: false, changed: false };
    }
    const fromVal = sm.from || (sm.sender === 'designer' ? 'me' : 'cust');
    if (Number(sm.at) > (_pollAfter[ch.id] || 0)) _pollAfter[ch.id] = Number(sm.at);

    if (idx >= 0) {
      const ex = ch.messages[idx];
      let changed = false;
      if (!ex.srvId) { ex.srvId = sm.id; changed = true; }
      if (fromVal === 'me' && ex._st !== 'sent') { ex._st = 'sent'; changed = true; }
      if (sm.src && ex.src !== sm.src) { ex.src = sm.src; changed = true; }
      if (sm.at && ex.at !== sm.at) { ex.at = sm.at; changed = true; }
      if (sm.time && !ex.time) { ex.time = sm.time; changed = true; }
      if (_snap) {
        _snap.messages[ex.id] = '1';
        _snap.messages[sm.id] = '1';
        if (sm.clientMsgId) _snap.messages[sm.clientMsgId] = '1';
      }
      return { addedGuest: false, changed };
    }

    const msg = {
      id: sm.id,
      srvId: sm.id,
      clientMsgId: sm.clientMsgId || null,
      from: fromVal,
      type: sm.type || 'text',
      text: sm.text || '',
      src: sm.src || '',
      photoId: sm.photoId || null,
      time: sm.time || '',
      at: Number(sm.at) || Date.now(),
      readByDesigner: !!sm.readByDesigner,
      readByGuest: !!sm.readByGuest
    };
    if (fromVal === 'me') msg._st = 'sent';
    ch.messages.push(msg);
    ch.messages.sort((a, b) => (Number(a.at) || 0) - (Number(b.at) || 0));
    if (_snap) {
      _snap.messages[msg.id] = '1';
      if (msg.clientMsgId) _snap.messages[msg.clientMsgId] = '1';
    }
    return { addedGuest: fromVal === 'cust', changed: true };
  }

  async function pull() {
    if (!on() || !DB || _pulling) return false;
    const cfg = get();
    if (!cfg.since) {
      await bootstrap();
      if (typeof draw === 'function') draw(false);
      return true;
    }
    _pulling = true;
    try {
      const data = await api('GET', '/api/sync?since=' + encodeURIComponent(cfg.since || 0));
      const chg = data.changes || {};
      let anyChanged = false;

      _applying = true;
      try {
        if (Array.isArray(chg.customers) && chg.customers.length) {
          anyChanged = true;
          DB.customers = mergeArrayById(DB.customers, chg.customers, (item, prev) => {
            if (!item.photos) item.photos = (prev && prev.photos) ? prev.photos : { before: '', after: '' };
            return item;
          });
          if (_snap) {
            chg.customers.forEach(item => {
              if (item.deletedAt) { delete _snap.customers[item.id]; delete _snap.photos[item.id]; }
              else {
                const cur = custById(item.id);
                if (cur) _snap.customers[item.id] = JSON.stringify(custBody(cur));
              }
            });
          }
        }

        if (Array.isArray(chg.photos) && chg.photos.length) {
          chg.photos.forEach(ph => {
            if (!ph || !ph.customerId || (ph.kind !== 'before' && ph.kind !== 'after')) return;
            const c = custById(ph.customerId);
            if (!c) return;
            c.photos = c.photos || { before: '', after: '' };
            const nextUrl = ph.deletedAt ? '' : (ph.url || '');
            if (c.photos[ph.kind] !== nextUrl) {
              c.photos[ph.kind] = nextUrl;
              anyChanged = true;
            }
            if (_snap) _snap.photos[c.id] = photoSnapOf(c);
          });
        }

        if (Array.isArray(chg.bookings) && chg.bookings.length) {
          anyChanged = true;
          DB.bookings = mergeArrayById(DB.bookings, chg.bookings, (item, prev) => {
            if (prev && prev.paymentId && !item.paymentId) item.paymentId = prev.paymentId;
            return item;
          });
          if (_snap) {
            chg.bookings.forEach(item => {
              if (item.deletedAt) delete _snap.bookings[item.id];
              else _snap.bookings[item.id] = JSON.stringify(bookingBody(item));
            });
          }
        }

        if (Array.isArray(chg.visits) && chg.visits.length) {
          anyChanged = true;
          DB.payments = mergeArrayById(DB.payments, chg.visits);
          DB.payments.sort((a, b) => (String(a.at) < String(b.at) ? 1 : -1));
          if (_snap) {
            chg.visits.forEach(item => {
              if (item.deletedAt) delete _snap.payments[item.id];
              else _snap.payments[item.id] = JSON.stringify(visitBody(item));
            });
          }
        }

        if (Array.isArray(chg.passes) && chg.passes.length) {
          anyChanged = true;
          DB.customerPasses = mergeArrayById(DB.customerPasses, chg.passes, item => {
            if (item.productId && !item.passId) item.passId = item.productId;
            return item;
          });
          if (_snap) {
            chg.passes.forEach(item => {
              if (item.deletedAt) delete _snap.customerPasses[item.id];
              else _snap.customerPasses[item.id] = JSON.stringify(passBody(item));
            });
          }
        }

        if (Array.isArray(chg.chat_rooms) && chg.chat_rooms.length) {
          anyChanged = true;
          DB.chats = Array.isArray(DB.chats) ? DB.chats : [];
          chg.chat_rooms.forEach(rm => {
            if (!rm || !rm.id) return;
            const idx = DB.chats.findIndex(x => x && x.id === rm.id);
            if (rm.deletedAt) {
              if (idx >= 0) DB.chats.splice(idx, 1);
              if (_snap) delete _snap.chats[rm.id];
              return;
            }
            if (idx >= 0) {
              const ex = DB.chats[idx];
              ex.customerId = rm.customerId || ex.customerId || null;
              ex.name = rm.name || ex.name;
              ex.memo = rm.memo != null ? rm.memo : (ex.memo || '');
              // 지금 보고 있는 방이 아니면 서버 unread 그대로 반영
              if (!(S.sub === 'chatroom' && S.params && S.params.id === rm.id)) {
                ex.unread = Number(rm.unread) || 0;
              }
              ex.lastMessageAt = rm.lastMessageAt || ex.lastMessageAt || null;
              if (_snap) _snap.chats[rm.id] = JSON.stringify(chatRoomBody(ex));
            } else {
              const created = {
                id: rm.id,
                customerId: rm.customerId || null,
                name: rm.name || '손님',
                memo: rm.memo || '',
                unread: Number(rm.unread) || 0,
                lastMessageAt: rm.lastMessageAt || null,
                messages: []
              };
              DB.chats.push(created);
              if (_snap) _snap.chats[rm.id] = JSON.stringify(chatRoomBody(created));
            }
          });
        }

        let openRoomTouched = false;
        let openRoomNewGuest = false;
        if (Array.isArray(chg.chat_messages) && chg.chat_messages.length) {
          DB.chats = Array.isArray(DB.chats) ? DB.chats : [];
          chg.chat_messages.forEach(sm => {
            if (!sm || !sm.roomId) return;
            let ch = DB.chats.find(x => x && x.id === sm.roomId);
            if (!ch && !sm.deletedAt) {
              const c = sm.customerId ? custById(sm.customerId) : null;
              ch = { id: sm.roomId, customerId: c ? c.id : null, name: c ? c.name : '손님', memo: '', unread: 0, messages: [] };
              DB.chats.push(ch);
            }
            if (!ch) return;
            const res = mergeIncomingMessage(ch, sm);
            if (res.changed) {
              anyChanged = true;
              if (S.sub === 'chatroom' && S.params && S.params.id === ch.id) {
                openRoomTouched = true;
                if (res.addedGuest) openRoomNewGuest = true;
              }
            }
          });
        }

        // Priority 5: changes.designer (meta 얕은 병합, 로컬 화면 취향 settings는 보존)
        if (chg.designer && typeof chg.designer === 'object') {
          if (chg.designer.name) DB.designerName = chg.designer.name;
          const meta = chg.designer.meta;
          if (meta && typeof meta === 'object') {
            META_SYNC_KEYS.forEach(k => {
              if (meta[k] === undefined) return;
              if (meta[k] && typeof meta[k] === 'object' && !Array.isArray(meta[k])) {
                DB[k] = Object.assign({}, DB[k] || {}, meta[k]);
              } else {
                DB[k] = meta[k];
              }
            });
            if (Array.isArray(meta.passProducts)) DB.passes = meta.passProducts;
            if (_snap) _snap.meta = JSON.stringify(metaBody());
            anyChanged = true;
          }
        }

        relinkBookingPayments();
        if (anyChanged) persist();

        if (openRoomNewGuest && S.sub === 'chatroom' && S.params && S.params.id) {
          const curRoom = (DB.chats || []).find(x => x.id === S.params.id);
          if (curRoom) { curRoom.unread = 0; persist(); }
          markRead(S.params.id);
        }
        if (openRoomTouched) redrawChatSafe(S.params.id);
        else if (anyChanged && !($('#dlg') && $('#dlg').open)) redrawMainSafe();
      } finally {
        _applying = false;
      }

      const freshCfg = get();
      if (freshCfg) {
        freshCfg.since = Number(data.nextSince) || Number(data.serverTime) || freshCfg.since;
        freshCfg.lastSyncAt = Date.now();
        set(CUR.id, freshCfg);
      }
      _offline = false;
      _lastErr = '';
      return true;
    } catch (err) {
      if (err && err.isNetwork) {
        _offline = true;
        _lastErr = err.message;
      }
      return false;
    } finally {
      _pulling = false;
    }
  }

  function redrawMainSafe() {
    if (typeof draw !== 'function') return;
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT')) {
      if (typeof drawTabbar === 'function') drawTabbar();
      return;
    }
    draw(false);
  }

  function renderBubbleHtml(roomId, m) {
    const isMe = m.from === 'me';
    let stHtml = '';
    if (isMe && on()) {
      if (m._st === 'failed') {
        stHtml = `<button type="button" class="bub-st fail" data-act="chat-retry" data-id="${e(roomId)}" data-mid="${e(m.id)}">실패 · 다시 보내기</button>`;
      } else if (m._st === 'sending') {
        stHtml = `<span class="bub-st">보내는 중…</span>`;
      } else if (m._st === 'sent' || m.srvId) {
        stHtml = `<span class="bub-st">보냄</span>`;
      }
    }
    const meta = stHtml ? `<span class="bub-meta">${stHtml}<time>${e(m.time || '')}</time></span>` : `<time>${e(m.time || '')}</time>`;
    return m.type === 'photo'
      ? `<div class="bub-row ${isMe ? 'me' : ''}"><div class="bub photo"><img src="${e(m.src)}" alt="상담 사진"></div>${meta}</div>`
      : `<div class="bub-row ${isMe ? 'me' : ''}"><div class="bub">${e(m.text)}</div>${meta}</div>`;
  }

  function redrawChatSafe(roomId, scrollBottom) {
    if (typeof S === 'undefined' || S.sub !== 'chatroom' || !S.params || S.params.id !== roomId) return;
    const ch = (DB.chats || []).find(x => x.id === roomId);
    const log = $('#overScroll .chat-log');
    if (ch && log) {
      const os = $('#overScroll');
      const nearBottom = os ? (os.scrollHeight - os.scrollTop - os.clientHeight < 100) : true;
      const msgs = ch.messages || [];
      log.innerHTML = `<div class="chat-day">${e(ch.name)}님과의 상담${ch.memo ? ' · ' + e(ch.memo) : ''}</div>` +
        msgs.map(m => renderBubbleHtml(ch.id, m)).join('') +
        (msgs.length ? '' : `<div class="chat-empty">아직 대화가 없어요. 손님이 물어본 내용이나 보낼 답장을 적어 두세요.</div>`);
      if (os && (scrollBottom || nearBottom)) os.scrollTop = os.scrollHeight;
      if (typeof drawTabbar === 'function') drawTabbar();
      return;
    }
    if (typeof draw === 'function') draw(false);
  }

  /* ── 쓰기 푸시 (SRV.kick -> SRV.push) ──────────────────── */
  function kick() {
    if (_applying || !on()) return;
    clearTimeout(_pushTimer);
    _pushTimer = setTimeout(() => { push(); }, 300);
  }

  function scheduleRetry() {
    if (_retryTimer || !on()) return;
    _retryTimer = setTimeout(() => {
      _retryTimer = null;
      if (on()) push();
    }, 30000);
  }

  async function safeDelete(path) {
    try {
      await api('DELETE', path);
      return true;
    } catch (err) {
      if (err && err.status === 404) return true;
      throw err;
    }
  }

  async function push() {
    if (!on() || !DB) return;
    if (_pushing) { _pushPending = true; return; }
    if (!_snap) snapshot({ skipUnsent: true });
    if (!_snap) return;

    _pushing = true;
    let hadError = false;
    let shouldRetryTimer = false;
    let localMutated = false;
    let touchedRoomId = null;

    const recordErr = err => {
      hadError = true;
      _lastErr = (err && err.message) || '동기화 오류';
      if (!err || err.isNetwork || (err.status && err.status >= 500)) {
        _offline = true;
        shouldRetryTimer = true;
      }
    };

    try {
      // 0. 설정/메뉴 meta (바뀐 경우만)
      const curMetaJson = JSON.stringify(metaBody());
      if (curMetaJson !== _snap.meta) {
        try {
          await api('PUT', '/api/designer/meta', { meta: metaBody() });
          _snap.meta = curMetaJson;
        } catch (err) {
          if (err && err.code === 'slug_taken' && DB.online && !DB.online.enabled) {
            try {
              const fallback = metaBody();
              fallback.online = Object.assign({}, fallback.online, { slug: '' });
              await api('PUT', '/api/designer/meta', { meta: fallback });
              _snap.meta = curMetaJson;
            } catch (e2) { recordErr(e2); }
          } else {
            recordErr(err);
          }
        }
      }

      // 1. customers (+ 전/후 사진)
      const curCustMap = {};
      for (const c of (DB.customers || [])) {
        if (!c || !c.id) continue;
        curCustMap[c.id] = c;
        const body = custBody(c);
        if (!body.name) continue;
        const ser = JSON.stringify(body);
        if (_snap.customers[c.id] !== ser) {
          try {
            await api('PUT', '/api/customers/' + encodeURIComponent(c.id), body);
            _snap.customers[c.id] = ser;
          } catch (err) {
            recordErr(err);
            continue;
          }
        }
        // 전/후 사진 (data URL 또는 삭제만 전송, http URL은 절대 보내지 않음)
        const pSnap = photoSnapOf(c);
        if (_snap.photos[c.id] !== pSnap) {
          const prevPh = _snap.photos[c.id] ? JSON.parse(_snap.photos[c.id]) : { b: '', a: '' };
          const p = c.photos || {};
          const pBody = {};
          let needSend = false;
          if (typeof p.before === 'string' && p.before.startsWith('data:')) {
            pBody.before = p.before; needSend = true;
          } else if (!p.before && prevPh.b) {
            pBody.before = ''; needSend = true;
          }
          if (typeof p.after === 'string' && p.after.startsWith('data:')) {
            pBody.after = p.after; needSend = true;
          } else if (!p.after && prevPh.a) {
            pBody.after = ''; needSend = true;
          }
          if (needSend) {
            try {
              const pres = await api('PUT', '/api/customers/' + encodeURIComponent(c.id) + '/photos', pBody);
              if (pres && pres.photos) {
                c.photos = c.photos || {};
                if (pBody.before !== undefined) c.photos.before = pres.photos.before || '';
                if (pBody.after !== undefined) c.photos.after = pres.photos.after || '';
                localMutated = true;
              }
              _snap.photos[c.id] = photoSnapOf(c);
            } catch (err) {
              recordErr(err);
            }
          } else {
            _snap.photos[c.id] = pSnap;
          }
        }
      }
      for (const id of Object.keys(_snap.customers)) {
        if (!curCustMap[id]) {
          try {
            await safeDelete('/api/customers/' + encodeURIComponent(id));
            delete _snap.customers[id];
            delete _snap.photos[id];
          } catch (err) { recordErr(err); }
        }
      }

      // 2. bookings
      const curBkMap = {};
      for (const b of (DB.bookings || [])) {
        if (!b || !b.id) continue;
        curBkMap[b.id] = b;
        if (b._naverPending) continue;
        const body = bookingBody(b);
        if (!body.date || !body.time || (!body.customerName && !body.customerId)) continue;
        const ser = JSON.stringify(body);
        if (_snap.bookings[b.id] !== ser) {
          try {
            await api('PUT', '/api/bookings/' + encodeURIComponent(b.id), body);
            _snap.bookings[b.id] = ser;
          } catch (err) { recordErr(err); }
        }
      }
      for (const id of Object.keys(_snap.bookings)) {
        if (!curBkMap[id]) {
          try {
            await safeDelete('/api/bookings/' + encodeURIComponent(id));
            delete _snap.bookings[id];
          } catch (err) { recordErr(err); }
        }
      }

      // 3. payments -> /api/visits/:id
      const curPayMap = {};
      for (const p of (DB.payments || [])) {
        if (!p || !p.id) continue;
        curPayMap[p.id] = p;
        const body = visitBody(p);
        const ser = JSON.stringify(body);
        if (_snap.payments[p.id] !== ser) {
          try {
            await api('PUT', '/api/visits/' + encodeURIComponent(p.id), body);
            _snap.payments[p.id] = ser;
          } catch (err) { recordErr(err); }
        }
      }
      for (const id of Object.keys(_snap.payments)) {
        if (!curPayMap[id]) {
          try {
            await safeDelete('/api/visits/' + encodeURIComponent(id));
            delete _snap.payments[id];
          } catch (err) { recordErr(err); }
        }
      }

      // 4. customerPasses -> /api/passes/:id
      const curPassMap = {};
      for (const cp of (DB.customerPasses || [])) {
        if (!cp || !cp.id) continue;
        curPassMap[cp.id] = cp;
        const body = passBody(cp);
        if (!body.customerId) continue;
        const ser = JSON.stringify(body);
        if (_snap.customerPasses[cp.id] !== ser) {
          try {
            await api('PUT', '/api/passes/' + encodeURIComponent(cp.id), body);
            _snap.customerPasses[cp.id] = ser;
          } catch (err) { recordErr(err); }
        }
      }
      for (const id of Object.keys(_snap.customerPasses)) {
        if (!curPassMap[id]) {
          try {
            await safeDelete('/api/passes/' + encodeURIComponent(id));
            delete _snap.customerPasses[id];
          } catch (err) { recordErr(err); }
        }
      }

      // 5. chats (방 메타)
      const curChatMap = {};
      for (const ch of (DB.chats || [])) {
        if (!ch || !ch.id) continue;
        curChatMap[ch.id] = ch;
        const body = chatRoomBody(ch);
        const ser = JSON.stringify(body);
        if (_snap.chats[ch.id] !== ser) {
          try {
            await api('PUT', '/api/chats/' + encodeURIComponent(ch.id), body);
            _snap.chats[ch.id] = ser;
          } catch (err) { recordErr(err); }
        }
      }
      for (const id of Object.keys(_snap.chats)) {
        if (!curChatMap[id]) {
          try {
            await safeDelete('/api/chats/' + encodeURIComponent(id));
            delete _snap.chats[id];
          } catch (err) { recordErr(err); }
        }
      }

      // 6. 메시지: from==='me' 이고 아직 스냅샷에 없는 것 순서대로 전송
      outerMsg:
      for (const ch of (DB.chats || [])) {
        if (!ch || !ch.id || !_snap.chats[ch.id]) continue;
        const msgs = ch.messages || [];
        for (let i = 0; i < msgs.length; i++) {
          const m = msgs[i];
          if (!m || !m.id || m.from !== 'me') continue;
          if (_snap.messages[m.id] || (m.srvId && _snap.messages[m.srvId])) continue;
          // 사진 메시지인데 이미 http 서명 URL이면 보낸 것으로 간주
          if (m.type === 'photo' && m.src && /^https?:\/\//i.test(m.src)) {
            m._st = 'sent';
            _snap.messages[m.id] = '1';
            localMutated = true;
            continue;
          }
          const payload = {
            clientMsgId: m.id,
            type: m.type === 'photo' ? 'photo' : 'text',
            text: m.text || '',
            photoDataUrl: (m.type === 'photo' && m.src && m.src.startsWith('data:')) ? m.src : undefined
          };
          try {
            const res = await api('POST', '/api/chats/' + encodeURIComponent(ch.id) + '/messages', payload);
            const sm = res && res.message;
            m._st = 'sent';
            if (sm && sm.id) {
              m.srvId = sm.id;
              _snap.messages[sm.id] = '1';
            }
            if (m.type === 'photo' && sm && sm.src) m.src = sm.src;
            if (sm && sm.at) {
              m.at = sm.at;
              ch.lastMessageAt = sm.at;
              if (sm.at > (_pollAfter[ch.id] || 0)) _pollAfter[ch.id] = sm.at;
            }
            _snap.messages[m.id] = '1';
            localMutated = true;
            touchedRoomId = ch.id;
          } catch (err) {
            m._st = 'failed';
            localMutated = true;
            touchedRoomId = ch.id;
            recordErr(err);
            if (err && !err.isNetwork && err.status && err.status < 500) {
              toast(err.message || '메시지를 보내지 못했어요');
            }
            break outerMsg; // 순서 보장을 위해 나머지 메시지 중단
          }
        }
      }

      if (localMutated) saveLocal();

      if (!hadError) {
        _offline = false;
        _lastErr = '';
        if (_retryTimer) { clearTimeout(_retryTimer); _retryTimer = null; }
        const cfg = get();
        if (cfg) {
          cfg.lastSyncAt = Date.now();
          set(CUR.id, cfg);
        }
      } else if (shouldRetryTimer) {
        scheduleRetry();
      }

      if (touchedRoomId) redrawChatSafe(touchedRoomId, false);
      else if (typeof S !== 'undefined' && S.sub === 'settings' && !($('#dlg') && $('#dlg').open)) redrawMainSafe();
    } finally {
      _pushing = false;
      if (_pushPending) {
        _pushPending = false;
        kick();
      }
    }
  }

  async function retryMessage(roomId, msgId) {
    if (!on() || !DB) return;
    const ch = (DB.chats || []).find(x => x.id === roomId);
    if (!ch) return;
    const m = (ch.messages || []).find(x => x.id === msgId);
    if (!m) return;
    m._st = 'sending';
    if (_snap) {
      delete _snap.messages[m.id];
      if (m.srvId) delete _snap.messages[m.srvId];
    }
    saveLocal();
    redrawChatSafe(roomId, false);
    await push();
  }

  async function markRead(roomId) {
    if (!on() || !roomId) return;
    if (_snap && !_snap.chats[roomId]) return;
    try {
      await api('POST', '/api/chats/' + encodeURIComponent(roomId) + '/read', {});
    } catch (_) {}
  }

  /* ── 상담방 5초 폴링 (화면에 보일 때만) ──────────────────── */
  function startPoll(roomId) {
    if (!on() || !roomId) { stopPoll(); return; }
    if (document.visibilityState !== 'visible') { stopPoll(); return; }
    if (_pollTimer && _pollRoomId === roomId) return;
    stopPoll();
    _pollRoomId = roomId;
    const ch = DB && (DB.chats || []).find(x => x.id === roomId);
    if (ch && _pollAfter[roomId] === undefined) {
      let maxAt = 0;
      (ch.messages || []).forEach(m => {
        if ((m.srvId || m.from === 'cust') && Number(m.at) > maxAt) maxAt = Number(m.at);
      });
      _pollAfter[roomId] = maxAt;
    }
    _pollTimer = setInterval(() => { pollOnce(roomId); }, 5000);
  }

  function stopPoll() {
    if (_pollTimer) {
      clearInterval(_pollTimer);
      _pollTimer = null;
    }
    _pollRoomId = null;
  }

  async function pollOnce(roomId) {
    if (_polling || !on() || !DB) return;
    if (typeof S === 'undefined' || S.sub !== 'chatroom' || !S.params || S.params.id !== roomId) {
      stopPoll();
      return;
    }
    if (document.visibilityState !== 'visible') {
      stopPoll();
      return;
    }
    if (_snap && !_snap.chats[roomId]) return; // 아직 서버에 생성되기 전 방

    _polling = true;
    try {
      const after = _pollAfter[roomId] || 0;
      const data = await api('GET', `/api/chats/${encodeURIComponent(roomId)}/messages?after=${encodeURIComponent(after)}`);
      const msgs = Array.isArray(data.messages) ? data.messages : [];
      if (!msgs.length) return;
      const ch = (DB.chats || []).find(x => x.id === roomId);
      if (!ch) return;
      let changed = false;
      let hasNewGuest = false;
      msgs.forEach(sm => {
        const r = mergeIncomingMessage(ch, sm);
        if (r.changed) changed = true;
        if (r.addedGuest) hasNewGuest = true;
      });
      if (hasNewGuest) {
        ch.unread = 0;
        markRead(roomId);
      }
      if (changed) {
        saveLocal();
        redrawChatSafe(roomId, hasNewGuest);
      }
      _offline = false;
    } catch (_) {
      // 일시 오류는 다음 5초 폴링에서 재시도
    } finally {
      _polling = false;
    }
  }

  function tick() {
    if (!on()) {
      stopPoll();
      return;
    }
    if (typeof S !== 'undefined' && S.sub === 'chatroom' && S.params && S.params.id && document.visibilityState === 'visible') {
      startPoll(S.params.id);
    } else {
      stopPoll();
    }
  }

  /* ── 손님 링크 발급·목록·폐기 (Priority 3) ──────────────── */
  async function ensureRoomSynced(roomId) {
    if (!DB) return;
    const ch = (DB.chats || []).find(x => x.id === roomId);
    if (!ch) throw new Error('상담방을 찾을 수 없어요.');
    if (ch.customerId) {
      const c = custById(ch.customerId);
      if (c && (!_snap || !_snap.customers[c.id])) {
        const cb = custBody(c);
        await api('PUT', '/api/customers/' + encodeURIComponent(c.id), cb);
        if (_snap) _snap.customers[c.id] = JSON.stringify(cb);
      }
    }
    const rb = chatRoomBody(ch);
    const rSer = JSON.stringify(rb);
    if (!_snap || _snap.chats[ch.id] !== rSer) {
      await api('PUT', '/api/chats/' + encodeURIComponent(ch.id), rb);
      if (_snap) _snap.chats[ch.id] = rSer;
    }
  }

  async function createGuestToken(roomId, expiresInDays = 7) {
    await ensureRoomSynced(roomId);
    return api('POST', `/api/chats/${encodeURIComponent(roomId)}/guest-token`, {
      expiresInDays
    });
  }

  async function listGuestTokens(roomId) {
    const data = await api('GET', '/api/guest-tokens');
    const all = Array.isArray(data.guestTokens) ? data.guestTokens : [];
    return roomId ? all.filter(t => t.roomId === roomId) : all;
  }

  async function revokeGuestToken(tokenId) {
    return api('DELETE', '/api/guest-tokens/' + encodeURIComponent(tokenId));
  }

  /* ── 네이버 예약 붙여넣기 서버 기록 (Priority 4) ─────────── */
  async function recordNaverImport(localBk, rawText, parsed) {
    if (!on() || !localBk) return;
    try {
      if (localBk.customerId) {
        const c = custById(localBk.customerId);
        if (c && (!_snap || !_snap.customers[c.id])) {
          const cb = custBody(c);
          await api('PUT', '/api/customers/' + encodeURIComponent(c.id), cb);
          if (_snap) _snap.customers[c.id] = JSON.stringify(cb);
        }
      }
      const res = await api('POST', '/api/naver-imports', {
        rawText: String(rawText || ''),
        parsed: parsed && typeof parsed === 'object' ? parsed : {},
        source: 'paste',
        booking: {
          date: localBk.date,
          time: localBk.time,
          customerId: localBk.customerId || null,
          customerName: localBk.customerName || '',
          customerPhone: localBk.customerPhone || '',
          serviceId: localBk.serviceId || null,
          serviceName: localBk.serviceName || '',
          price: localBk.price || 0,
          staffId: localBk.staffId || null,
          memo: localBk.memo || ''
        }
      });
      delete localBk._naverPending;
      if (res && res.booking && res.booking.id) {
        const oldId = localBk.id;
        localBk.id = res.booking.id;
        localBk.naverImportId = res.id || null;
        if (_snap) {
          delete _snap.bookings[oldId];
          _snap.bookings[localBk.id] = JSON.stringify(bookingBody(localBk));
        }
        saveLocal();
        redrawMainSafe();
      } else {
        saveLocal();
        kick();
      }
    } catch (_) {
      delete localBk._naverPending;
      saveLocal();
      kick();
    }
  }

  /* ── PIN 변경 · 세션 관리 (Priority 5) ──────────────────── */
  async function changePin(currentPin, newPin, logoutOthers = true) {
    return api('POST', '/api/auth/pin', { currentPin, newPin, logoutOthers });
  }

  async function listSessions() {
    const data = await api('GET', '/api/sessions');
    return Array.isArray(data.sessions) ? data.sessions : [];
  }

  async function revokeOtherSessions() {
    return api('DELETE', '/api/sessions');
  }

  async function revokeSession(id) {
    return api('DELETE', '/api/sessions/' + encodeURIComponent(id));
  }

  /* ── 앱 열기 · 잠금 · 탭 전환 타이머 관리 ───────────────── */
  function stopTimers() {
    stopPoll();
    if (_pushTimer) { clearTimeout(_pushTimer); _pushTimer = null; }
    if (_retryTimer) { clearTimeout(_retryTimer); _retryTimer = null; }
    if (_pullTimer) { clearInterval(_pullTimer); _pullTimer = null; }
    _pushPending = false;
  }

  function ensurePullTimer() {
    if (_pullTimer || !on()) return;
    _pullTimer = setInterval(() => {
      if (on() && document.visibilityState === 'visible') pull();
    }, 30000);
  }

  function afterOpen() {
    if (typeof BK_ST === 'object' && BK_ST && !BK_ST.no_show) BK_ST.no_show = '노쇼';
    stopTimers();
    _snap = null;
    _pollAfter = {};
    _offline = false;
    _lastErr = '';
    if (!on()) return;

    snapshot({ skipUnsent: true });
    pull().then(() => {
      // 보내지 못한 로컬 변경이 남아 있으면 이어서 push
      push();
    });
    ensurePullTimer();
  }

  function onLock() {
    stopTimers();
    _snap = null;
    _pollAfter = {};
    _offline = false;
    _lastErr = '';
  }

  document.addEventListener('visibilitychange', () => {
    if (!on()) return;
    if (document.visibilityState === 'visible') {
      tick();
      const cfg = get();
      if (!cfg || Date.now() - (cfg.lastSyncAt || 0) > 5000) pull();
    } else {
      stopPoll();
    }
  });

  return {
    key, get, set, clear, on, lastUrl, host, statusLine, isOffline,
    api, health, designers, login, register, disconnect,
    bootstrap, applyBootstrap, migrate, pull, push, kick,
    snapshot, hasSnap, retryMessage, markRead,
    startPoll, stopPoll, tick, renderBubbleHtml,
    createGuestToken, listGuestTokens, revokeGuestToken,
    recordNaverImport, changePin, listSessions, revokeOtherSessions, revokeSession,
    afterOpen, onLock
  };
})();
