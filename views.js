/* ═══════════════════════════════════════════════════════════
   위어스 살롱 매니저 v5 · 다섯 탭 화면 (홈 · 예약 · 결제 · 고객 · 더보기)
   ═══════════════════════════════════════════════════════════ */

const aClass = s => 'a' + ([...String(s || '?')].reduce((a, c) => a + c.codePointAt(0), 0) % 5);
const initialOf = name => e([...String(name || '?').trim()][0] || '?');
const avatar = (name, cls = '') => `<span class="avatar ${cls} ${aClass(name)}" aria-hidden="true">${initialOf(name)}</span>`;
const BK_ST = { pending: '예정', done: '완료', canceled: '취소' };
const PAY_M = { card: '카드', cash: '현금', transfer: '계좌이체' };
const gradePill = g => `<span class="pill" style="background:${g.color}1f;color:${g.color}">${e(g.name)}</span>`;
const activeStaff = () => DB.staff.filter(s => s.active !== false);
const lowStock = () => DB.inventory.filter(i => i.qty <= i.min);

/* ═══════════════════════════════════════════════════════════
   홈
   ═══════════════════════════════════════════════════════════ */
TABS.home = () => {
  const t = todayStr();
  const hs = homeStats();
  const ck = DB.checklist;
  const items = [
    ['shop', '매장 정보 입력', '예약 페이지·알림톡에 보이는 매장 이름과 연락처'],
    ['hours', '영업시간 설정', '기본값(10~20시) 대신 실제 시간으로'],
    ['online', '온라인 예약 링크 켜기', '인스타·카톡에 링크만 걸면 24시간 예약'],
    ['booking', '첫 예약 등록', '오늘 손님부터 예약으로 남겨보세요'],
    ['sale', '첫 매출 기록', '매출을 넣으면 예상 부가세가 바로 보여요'],
    ['services', '시술 메뉴 등록', '가격·소요 시간을 넣어 두면 예약이 빨라요'],
  ];
  const doneN = items.filter(([k]) => ck[k]).length;
  const pendingBk = DB.bookings.filter(b => b.date === t && b.status !== 'canceled').sort((a, b) => (a.time > b.time ? 1 : -1));
  const doneBk = pendingBk.filter(b => b.status === 'done').length;
  const planD = Math.max(0, monthsBetweenDays(t, DB.plan.trialEnd));

  let checklistHtml = '';
  if (!ck.hidden) {
    if (doneN >= items.length) {
      checklistHtml = `<div class="checklist" style="padding-bottom:14px">
        <div class="cl-head">
          ${chari(44, 'happy')}
          <div class="w"><h3>설정을 모두 마쳤어요</h3><p>이제 손님을 맞을 준비가 끝났어요. 오늘도 좋은 하루!</p></div>
          <button class="ib" data-act="checklist-hide" aria-label="체크리스트 닫기">${icon('x')}</button>
        </div></div>`;
    } else {
      const sorted = items.slice().sort((a, b) => (ck[a[0]] ? 1 : 0) - (ck[b[0]] ? 1 : 0));
      checklistHtml = `<div class="checklist">
        <div class="cl-head">
          <div class="w">
            <h3>시작 체크리스트 <em>${doneN}/6</em></h3>
            <p>매장 정보·메뉴·영업시간·예약 링크를 한 화면에서</p>
          </div>
          <button class="ib" data-act="checklist-hide" aria-label="체크리스트 닫기">${icon('x')}</button>
        </div>
        <div class="bar"><i style="width:${(doneN / items.length) * 100}%"></i></div>
        <button class="btn main full" data-act="quick-setup">${icon('plus')}1분 빠른 설정 시작</button>
        <div class="cl-items">
          ${sorted.map(([k, title, sub]) => `
            <button class="cl-item ${ck[k] ? 'done' : ''}" data-act="checklist-go" data-key="${k}">
              <span class="ck">${icon('check')}</span>
              <span class="w"><b>${title}</b><p>${sub}</p></span>
              ${icon('chev', 'chev')}
            </button>`).join('')}
        </div>
      </div>`;
    }
  }

  const statCard = (label, dot, val, sub, delta) => `
    <div class="stat">
      <div class="lb"><i class="${dot}"></i>${label}</div>
      <div class="val">${val}</div>
      <div class="sub">${sub}</div>
      ${delta}
    </div>`;

  return `
  <div class="home-top">
    <div class="hello">
      <small>안녕하세요</small>
      <h1>${e(DB.shop.name)}</h1>
      <time>${dayLabel(t)}</time>
    </div>
    <div class="home-chari">${chari(54)}</div>
    <div class="acts">
      <button class="ib soft" data-act="toggle-theme" aria-label="다크 모드 전환">${icon(DB.settings.dark ? 'moon' : 'sun')}</button>
      <button class="ib soft" data-act="notif" aria-label="알림">${icon('bell')}</button>
    </div>
  </div>

  ${checklistHtml}

  <div class="stat-grid">
    ${statCard('오늘 매출', '', wonShort(hs.todayRev), `이번 달 ${wonShort(hs.monthRev)}`, deltaHtml(hs.todayRev, hs.todayRevPrev))}
    ${statCard('오늘 예약', 'v', `${hs.todayBk}건`, `완료 ${doneBk} · 예정 ${pendingBk.length - doneBk}`, deltaHtml(hs.todayBk, hs.todayBkPrev))}
    ${statCard('신규 고객', 'g', `${hs.newThisMonth}명`, `누계 ${hs.totalNew}명`, deltaHtml(hs.newThisMonth, hs.newLastMonth))}
    ${statCard('재방문율', 'a', `${hs.revisit}%`, '이번 달 결제 고객 기준', deltaHtml(hs.revisit, hs.revisitPrev))}
  </div>

  <div class="sec-t"><h2>빠른 메뉴</h2></div>
  <div class="quick-grid">
    <button data-act="new-booking"><span class="qi">${icon('cal')}</span>예약 추가</button>
    <button data-act="go-pay"><span class="qi v">${icon('card')}</span>결제 시작</button>
    <button data-act="open-online"><span class="qi g">${icon('globe')}</span>온라인 예약</button>
    <button data-act="new-customer"><span class="qi a">${icon('user')}</span>고객 추가</button>
  </div>

  <div class="sum3">
    <div><b>${hs.todayBk}</b><span>오늘 예약</span></div>
    <div><b>${DB.customers.length}</b><span>총 고객</span></div>
    <div><b>${activeStaff().length}</b><span>근무 직원</span></div>
  </div>

  <div class="sec-t"><h2>오늘 예약</h2><button data-act="go-book">전체보기 ${icon('chev', 'chev')}</button></div>
  <div class="home-sec">
    ${pendingBk.length ? `<div class="list">
      ${pendingBk.map(b => bookingRow(b, true)).join('')}
    </div>` : `<div class="card empty sm">
      ${chari(52)}
      <h3>오늘 예약이 없어요</h3>
      <p>여유로운 하루네요. 손님이 오시면 예약을 남겨 두세요.</p>
      <div class="row-btn"><button class="btn soft-blue sm" data-act="new-booking">${icon('plus')}예약 추가</button></div>
    </div>`}
  </div>

  <div class="sec-t"><h2>온라인 예약</h2></div>
  <div class="home-sec">
    <button class="banner-row" data-act="open-online">
      <span class="bi">${icon('globe')}</span>
      <span class="w"><b>온라인 예약 관리</b><p>${DB.online.enabled ? '예약 링크가 켜져 있어요 · 예약금 · 영업시간' : '꺼져 있어요 · 예약 링크 · 예약금 · 영업시간'}</p></span>
      ${icon('chev', 'chev')}
    </button>
  </div>

  <div class="sec-t"><h2>플랜</h2></div>
  <div class="home-sec">
    <div class="plan-card" style="margin:0 0 8px">
      <div class="top"><b>프로 플랜</b><span class="pill blue">무료체험</span></div>
      <div class="bar"><i style="width:${clamp(100 - Math.round((planD / 31) * 100), 4, 100)}%"></i></div>
      <div class="meta"><span>${dayLabel(DB.plan.trialStart)} 시작</span><em>D-${planD}</em></div>
      <button class="btn line full sm" data-act="open-plan">플랜 관리 및 업그레이드</button>
    </div>
  </div>
  <div style="height:12px"></div>
  `;
};

function bookingRow(b, compact = false) {
  const st = b.status;
  const staff = staffById(b.staffId);
  const timeCls = compact ? '' : '';
  return `<button class="row bk-row ${st === 'canceled' ? 'canceled' : ''}" data-act="bk-open" data-id="${b.id}">
    <span class="bk-time">${timeLabel(b.time).replace('오전 ', '').replace('오후 ', '').replace(':', ':')}<small>${compact ? (b.customerName ? '' : '') + (b.date !== todayStr() ? dayShort(b.date) : '') : esc(staff ? staff.name : '')}</small></span>
    <span class="w">
      <b>${e(b.customerName)} <span class="st ${st}">${BK_ST[st]}</span></b>
      <p>${e(b.serviceName)}${b.memo ? ' · ' + e(b.memo) : ''}</p>
    </span>
    <span class="r">${won(b.price || 0)}</span>
  </button>`;
}

ACT['toggle-theme'] = () => {
  DB.settings.dark = !DB.settings.dark;
  save(); applyPrefs(); draw();
};
ACT['go-book'] = () => goTab('book');
ACT['go-pay'] = () => goTab('pay');
ACT['open-online'] = () => openSub('online');
ACT['open-plan'] = () => openSub('plan');

ACT['checklist-hide'] = () => { DB.checklist.hidden = true; save(); draw(); };
ACT['checklist-go'] = el => {
  const k = el.dataset.key;
  if (k === 'shop' || k === 'hours') return openQuickSetup();
  if (k === 'online') return openSub('online');
  if (k === 'booking') return openBookingForm();
  if (k === 'sale') return goTab('pay');
  if (k === 'services') return openSub('services');
};
ACT['quick-setup'] = () => openQuickSetup();

function openQuickSetup() {
  const sh = DB.shop, hr = DB.hours, on = DB.online;
  openSheet('1분 빠른 설정', `
    <p class="lead">매장 이름·영업시간·온라인 예약 링크만 넣으면 바로 시작할 수 있어요.</p>
    <form id="shf" novalidate>
      <label class="f"><span>매장 이름</span><input name="name" value="${e(sh.name)}" placeholder="예) 성균 정님의 샵"></label>
      <div class="two">
        <label class="f"><span>대표 전화</span><input name="phone" type="tel" value="${e(sh.phone)}" placeholder="010-0000-0000"></label>
        <label class="f"><span>대표자</span><input name="owner" value="${e(sh.owner)}" placeholder="대표자 이름"></label>
      </div>
      <div class="two">
        <label class="f"><span>영업 시작</span><input name="open" type="time" value="${e(hr.open)}"></label>
        <label class="f"><span>영업 종료</span><input name="close" type="time" value="${e(hr.close)}"></label>
      </div>
      <div class="tickrow" style="padding:14px 0 0">
        <div class="w"><b>온라인 예약 링크 켜기</b><p>인스타·카톡에 링크만 걸면 24시간 예약을 받아요</p></div>
        <input type="checkbox" name="online" ${on.enabled ? 'checked' : ''} style="width:24px;height:24px;accent-color:var(--main)">
      </div>
      <div class="ft">
        <button type="button" class="btn" data-act="sheet-close">나중에</button>
        <button type="submit" class="btn main">설정 저장</button>
      </div>
    </form>`, fd => {
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('매장 이름을 넣어 주세요'); return false; }
    DB.shop.name = name;
    DB.shop.phone = String(fd.get('phone') || '').trim();
    DB.shop.owner = String(fd.get('owner') || '').trim();
    DB.hours.open = fd.get('open') || '10:00';
    DB.hours.close = fd.get('close') || '20:00';
    DB.checklist.shop = true; DB.checklist.hours = true;
    if (fd.get('online')) { DB.online.enabled = true; DB.checklist.online = true; }
    save(); toast('기본 설정을 저장했어요'); draw();
  });
}

ACT['notif'] = () => {
  const t = todayStr();
  const list = [];
  const pend = DB.bookings.filter(b => b.date === t && b.status === 'pending').sort((a, b) => (a.time > b.time ? 1 : -1));
  if (pend.length) list.push({ ic: 'cal', title: `오늘 예약 ${pend.length}건이 남았어요`, sub: `다음 예약 ${timeLabel(pend[0].time)} · ${pend[0].customerName} ${pend[0].serviceName}`, act: 'notif-book' });
  const lows = lowStock();
  if (lows.length) list.push({ ic: 'box', title: `재고가 부족한 품목 ${lows.length}개`, sub: lows.map(i => i.name).slice(0, 2).join(', ') + (lows.length > 2 ? ' 외' : ''), act: 'open-inventory' });
  const planD = Math.max(0, monthsBetweenDays(t, DB.plan.trialEnd));
  list.push({ ic: 'star', title: `프로 플랜 무료체험 D-${planD}`, sub: '체험이 끝나기 전에 플랜을 확인해 보세요', act: 'open-plan' });
  const unused = DB.issued.filter(x => !x.used).length;
  if (unused) list.push({ ic: 'coupon', title: `아직 쓰지 않은 쿠폰 ${unused}장`, sub: '고객에게 발급된 쿠폰이 남아 있어요', act: 'open-coupons' });
  if (!list.length) list.push({ ic: 'bell', title: '새 알림이 없어요', sub: '예약과 매출이 생기면 여기서 알려드릴게요' });
  openSheet('알림', `<div class="list" style="margin-top:12px">
    ${list.map(x => `<button class="row" data-act="${x.act}">
      <span class="ri soft">${icon(x.ic)}</span>
      <span class="w"><b>${e(x.title)}</b><p>${e(x.sub)}</p></span>
      ${icon('chev', 'chev')}
    </button>`).join('')}
  </div>`);
};
ACT['notif-book'] = () => { closeSheet(); goTab('book'); };
ACT['open-inventory'] = () => { closeSheet(); openSub('inventory'); };
ACT['open-coupons'] = () => { closeSheet(); openSub('coupons'); };

/* ═══════════════════════════════════════════════════════════
   예약
   ═══════════════════════════════════════════════════════════ */
TABS.book = () => {
  const t = todayStr();
  const mode = S.bkMode;
  let list = DB.bookings.slice();
  if (mode === 'day') list = list.filter(b => b.date === S.bkDate);
  else if (mode === 'next') list = list.filter(b => b.date >= t && b.status === 'pending');
  if (S.bkFilter !== 'all') list = list.filter(b => (S.bkFilter === 'active' ? b.status !== 'canceled' : b.status === S.bkFilter));
  const q = S.bkQ.trim().toLowerCase();
  if (q) list = list.filter(b => [b.customerName, b.serviceName, (staffById(b.staffId) || {}).name, b.memo].join(' ').toLowerCase().includes(q));
  if (mode === 'day') list.sort((a, b) => (a.time > b.time ? 1 : -1));
  else if (mode === 'next') list.sort((a, b) => ((a.date + a.time) > (b.date + b.time) ? 1 : -1));
  else list.sort((a, b) => ((a.date + a.time) < (b.date + b.time) ? 1 : -1));

  const d = S.bkDate;
  const rel = relDay(d);

  return `
  <div class="topbar">
    <h1>예약 관리</h1>
    <div class="acts"><button class="btn sm main" data-act="new-booking">${icon('plus')}예약</button></div>
  </div>
  <div class="pad" style="padding-bottom:0;padding-top:2px">
    <div class="seg">
      <button class="${mode === 'day' ? 'on' : ''}" data-act="bk-mode" data-mode="day">날짜별</button>
      <button class="${mode === 'next' ? 'on' : ''}" data-act="bk-mode" data-mode="next">다음 예약</button>
      <button class="${mode === 'all' ? 'on' : ''}" data-act="bk-mode" data-mode="all">전체</button>
    </div>
  </div>
  ${mode === 'day' ? `<div class="date-nav" style="padding-top:10px">
    <button class="ib" data-act="bk-day" data-n="-1" aria-label="이전 날">${icon('back')}</button>
    <button class="dn" data-act="bk-today">${dayLabel(d)} ${rel ? `<small>${rel}</small>` : ''}</button>
    <button class="ib" data-act="bk-day" data-n="1" aria-label="다음 날">${icon('chev')}</button>
  </div>` : `<div style="height:8px"></div>`}
  <div style="padding:6px 18px 8px">
    <div class="find">${icon('find')}<input type="search" data-inp="bk-q" value="${e(S.bkQ)}" placeholder="고객명, 시술, 담당자 검색" enterkeyhint="search"></div>
  </div>
  <div style="padding:0 18px 10px">
    <div class="chips">
      ${[['all', '전체'], ['pending', '예정'], ['done', '완료'], ['canceled', '취소']].map(([k, lb]) =>
        `<button class="chip ${S.bkFilter === k ? 'on' : ''}" data-act="bk-filter" data-f="${k}">${lb}</button>`).join('')}
    </div>
  </div>
  <div id="bkList" style="padding:0 18px calc(28px + var(--bot))">
    ${bookListHtml(list)}
  </div>`;
};

function bookListHtml(list) {
  if (!list.length) {
    const emptyDay = S.bkMode === 'day';
    return `<div class="card empty">
      ${chari(56)}
      <h3>${emptyDay ? '이 날짜에는 예약이 없어요' : S.bkFilter === 'pending' ? '예정된 예약이 없어요' : '등록된 예약이 없어요'}</h3>
      <p>${S.bkQ ? '검색어에 맞는 예약을 찾지 못했어요.' : '첫 예약을 추가하고 일정을 관리해 보세요.'}</p>
      <div class="row-btn"><button class="btn main" data-act="new-booking">${icon('plus')}예약 추가하기</button></div>
    </div>`;
  }
  if (S.bkMode === 'day') {
    return `<div class="list">${list.map(b => bookingRow(b, false)).join('')}</div>
      <p class="hint" style="text-align:center;padding:12px 0">예약을 누르면 상태 변경과 결제를 할 수 있어요.</p>`;
  }
  // 날짜별로 묶어서 보여 주기
  const groups = {};
  list.forEach(b => { (groups[b.date] = groups[b.date] || []).push(b); });
  return Object.keys(groups).sort((a, b) => (S.bkMode === 'next' ? (a > b ? 1 : -1) : (a < b ? 1 : -1))).map(date => {
    const rel = relDay(date);
    return `<div class="sec-t" style="padding:14px 2px 8px"><h2>${dayLabel(date)} ${rel ? `<span class="pill blue" style="margin-left:4px">${rel}</span>` : ''}</h2><span class="tiny muted">${groups[date].length}건</span></div>
      <div class="list">${groups[date].map(b => bookingRow(b, true)).join('')}</div>`;
  }).join('');
}

ACT['bk-mode'] = el => { S.bkMode = el.dataset.mode; draw(); };
ACT['bk-day'] = el => { S.bkDate = addDays(S.bkDate, Number(el.dataset.n)); draw(); };
ACT['bk-today'] = () => { S.bkDate = todayStr(); draw(); };
ACT['bk-filter'] = el => { S.bkFilter = el.dataset.f; draw(); };
INP['bk-q'] = el => { S.bkQ = el.value; const box = $('#bkList'); if (box) box.innerHTML = bookListHtml(filterBookList()); };
function filterBookList() {
  const t = todayStr();
  let list = DB.bookings.slice();
  if (S.bkMode === 'day') list = list.filter(b => b.date === S.bkDate);
  else if (S.bkMode === 'next') list = list.filter(b => b.date >= t && b.status === 'pending');
  if (S.bkFilter !== 'all') list = list.filter(b => b.status === S.bkFilter);
  const q = S.bkQ.trim().toLowerCase();
  if (q) list = list.filter(b => [b.customerName, b.serviceName, (staffById(b.staffId) || {}).name, b.memo].join(' ').toLowerCase().includes(q));
  if (S.bkMode === 'day') list.sort((a, b) => (a.time > b.time ? 1 : -1));
  else if (S.bkMode === 'next') list.sort((a, b) => ((a.date + a.time) > (b.date + b.time) ? 1 : -1));
  else list.sort((a, b) => ((a.date + a.time) < (b.date + b.time) ? 1 : -1));
  return list;
}

ACT['new-booking'] = () => openBookingForm();

function openBookingForm(editId = null, opts = {}) {
  const bk = editId ? DB.bookings.find(b => b.id === editId) : null;
  const svcs = DB.services;
  const staff = activeStaff();
  if (!svcs.length) { toast('먼저 시술 메뉴를 등록해 주세요'); return openSub('services'); }
  const preCust = bk ? bk.customerId : (opts.customerId || null);
  const preService = bk ? bk.serviceId : (opts.serviceId || null);
  const custOpts = DB.customers.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  openSheet(bk ? '예약 수정' : '새 예약', `
    <form id="shf" novalidate>
      <label class="f"><span>고객</span>
        <select name="customerId">
          <option value="__new" ${preCust ? '' : 'selected'}>+ 새 고객으로 등록</option>
          ${custOpts.map(c => `<option value="${c.id}" ${preCust === c.id ? 'selected' : ''}>${e(c.name)} · ${phoneFmt(c.phone)}</option>`).join('')}
        </select>
      </label>
      <div class="two">
        <label class="f"><span>고객 이름 (새 고객)</span><input name="newName" placeholder="예) 김민지"></label>
        <label class="f"><span>전화번호 (새 고객)</span><input name="newPhone" type="tel" placeholder="010-0000-0000"></label>
      </div>
      <label class="f"><span>시술</span>
        <select name="serviceId">
          ${svcs.map(s => `<option value="${s.id}" ${preService === s.id ? 'selected' : ''}>${e(s.name)} · ${won(s.price)} · ${s.min}분</option>`).join('')}
        </select>
      </label>
      <div class="two">
        <label class="f"><span>날짜</span><input name="date" type="date" value="${bk ? bk.date : (S.bkDate || todayStr())}"></label>
        <label class="f"><span>시간</span><input name="time" type="time" value="${bk ? bk.time : '11:00'}"></label>
      </div>
      <label class="f"><span>담당</span>
        <select name="staffId">
          ${staff.map(s => `<option value="${s.id}" ${bk && bk.staffId === s.id ? 'selected' : ''}>${e(s.name)} · ${e(s.role || '')}</option>`).join('')}
        </select>
      </label>
      <label class="f"><span>메모</span><input name="memo" value="${bk ? e(bk.memo || '') : ''}" placeholder="예) 첫 방문 · 상담 포함"></label>
      <div class="err" id="shErr"></div>
      <div class="ft">
        <button type="button" class="btn" data-act="sheet-close">취소</button>
        <button type="submit" class="btn main">${bk ? '수정 저장' : '예약 저장'}</button>
      </div>
    </form>`, fd => {
    const date = String(fd.get('date') || '');
    const time = String(fd.get('time') || '');
    const svc = svcById(fd.get('serviceId'));
    if (!date || !time) { toast('날짜와 시간을 넣어 주세요'); return false; }
    if (!svc) { toast('시술을 골라 주세요'); return false; }
    let customerId = fd.get('customerId');
    let customerName = '';
    if (customerId === '__new') {
      const nm = String(fd.get('newName') || '').trim();
      if (!nm) { toast('고객 이름을 넣어 주세요'); return false; }
      const ph = String(fd.get('newPhone') || '').trim();
      let c = ph ? DB.customers.find(x => x.phone && x.phone.replace(/\D/g, '') === ph.replace(/\D/g, '')) : null;
      if (!c) {
        c = { id: uid('c'), name: nm, phone: ph, channel: '예약', memo: '', points: 0, createdAt: Date.now(), gradeManual: null };
        DB.customers.unshift(c);
      }
      customerId = c.id; customerName = c.name;
    } else {
      const c = custById(customerId);
      if (!c) { toast('고객을 찾지 못했어요'); return false; }
      customerName = c.name;
    }
    const data = {
      date, time, customerId, customerName, serviceId: svc.id, serviceName: svc.name, price: svc.price,
      staffId: fd.get('staffId') || (staff[0] && staff[0].id) || null, memo: String(fd.get('memo') || '').trim(),
    };
    if (bk) Object.assign(bk, data);
    else DB.bookings.push(Object.assign({ id: uid('b'), status: 'pending', channel: '매장', createdAt: Date.now() }, data));
    DB.checklist.booking = true;
    save(); toast(bk ? '예약을 수정했어요' : '예약을 추가했어요');
    if (!bk && S.bkMode === 'next') S.bkMode = 'day';
    if (!bk) S.bkDate = date;
    draw();
  });
}

ACT['bk-open'] = el => openBookingDetail(el.dataset.id);

function openBookingDetail(id) {
  const b = DB.bookings.find(x => x.id === id);
  if (!b) return;
  const staff = staffById(b.staffId);
  const c = b.customerId ? custById(b.customerId) : null;
  const linkedPay = b.paymentId ? DB.payments.find(p => p.id === b.paymentId) : null;
  openSheet('예약 상세', `
    <div class="card flat" style="margin-top:12px;box-shadow:none;background:var(--soft)">
      <div style="display:flex;align-items:center;gap:12px">
        ${avatar(b.customerName)}
        <div class="w" style="flex:1;min-width:0">
          <b style="font-size:1.05rem;letter-spacing:-.02em">${e(b.customerName)}</b>
          <p class="tiny muted">${c ? phoneFmt(c.phone) + (c.phone ? ' · ' : '') + gradeOf(c).name + ' · ' + won(c.points) + '' : '고객 정보 없음'}</p>
        </div>
        <span class="st ${b.status} pill" style="border-radius:8px">${BK_ST[b.status]}</span>
      </div>
      <div style="margin-top:12px">
        <div class="kv"><span>시술</span><b>${e(b.serviceName)}</b></div>
        <div class="kv"><span>일시</span><b>${dayLabel(b.date)} ${timeLabel(b.time)}</b></div>
        <div class="kv"><span>담당</span><b>${e(staff ? staff.name : '미지정')}</b></div>
        <div class="kv"><span>금액</span><b>${won(b.price || 0)}</b></div>
        ${b.memo ? `<div class="kv"><span>메모</span><b>${e(b.memo)}</b></div>` : ''}
        ${linkedPay ? `<div class="kv"><span>결제</span><b>${won(linkedPay.total)} · ${PAY_M[linkedPay.method] || '카드'}</b></div>` : ''}
      </div>
    </div>
    <div class="sec"><h3>상태 변경</h3>
      <div style="display:flex;gap:7px">
        ${['pending', 'done', 'canceled'].map(s => `<button class="chip ${b.status === s ? 'on' : ''}" style="flex:1;justify-content:center" data-act="bk-status" data-id="${b.id}" data-s="${s}">${BK_ST[s]}</button>`).join('')}
      </div>
    </div>
    <div class="ft" style="flex-wrap:wrap">
      ${b.status !== 'done' ? `<button class="btn main" style="flex-basis:100%" data-act="bk-pay" data-id="${b.id}">${icon('card')}결제하기</button>` : ''}
      <button class="btn" data-act="bk-edit" data-id="${b.id}">${icon('edit')}수정</button>
      <button class="btn danger" data-act="bk-del" data-id="${b.id}">${icon('trash')}삭제</button>
    </div>`);
}

ACT['bk-status'] = el => {
  const b = DB.bookings.find(x => x.id === el.dataset.id);
  if (!b) return;
  b.status = el.dataset.s;
  save(); toast(`예약을 ${BK_ST[b.status]}으로 바꿨어요`);
  draw(); openBookingDetail(b.id);
};
ACT['bk-edit'] = el => openBookingForm(el.dataset.id);
ACT['bk-del'] = el => {
  const id = el.dataset.id;
  openSheet('예약을 지울까요?', `
    <p class="lead">이 예약 기록이 삭제돼요. 결제 기록은 그대로 남습니다.</p>
    <div class="ft"><button class="btn" data-act="sheet-close">취소</button><button class="btn danger" data-act="bk-del-yes" data-id="${id}">삭제</button></div>`);
};
ACT['bk-del-yes'] = el => {
  DB.bookings = DB.bookings.filter(x => x.id !== el.dataset.id);
  save(); closeSheet(); toast('예약을 삭제했어요'); draw();
};
ACT['bk-pay'] = el => {
  const b = DB.bookings.find(x => x.id === el.dataset.id);
  if (!b) return;
  closeSheet();
  resetPOS();
  if (b.customerId && custById(b.customerId)) POS.customerId = b.customerId; else POS.walkin = true;
  const svc = b.serviceId ? svcById(b.serviceId) : null;
  addPosItem('service', svc ? svc.id : null, b.serviceName, b.price || 0);
  POS.fromBooking = b.id;
  goTab('pay');
  showCheckout();
};

/* ═══════════════════════════════════════════════════════════
   결제 (POS)
   ═══════════════════════════════════════════════════════════ */
function posCustomer() { return POS.customerId ? custById(POS.customerId) : null; }
function posCalc() {
  const cust = posCustomer();
  let gross = 0;
  POS.cart.forEach(it => { if (!it.usePass) gross += it.price * it.qty; });
  const grade = cust ? gradeOf(cust) : null;
  const gradeDisc = cust && POS.gradeDisc && grade && grade.discount ? Math.floor(gross * grade.discount / 100) : 0;
  let couponDisc = 0, couponName = '';
  if (cust && POS.couponIssueId) {
    const iss = DB.issued.find(x => x.id === POS.couponIssueId && x.customerId === cust.id && !x.used);
    const c = iss ? DB.coupons.find(x => x.id === iss.couponId) : null;
    if (c && gross >= (c.minAmount || 0)) {
      couponDisc = c.type === 'percent' ? Math.floor(gross * c.value / 100) : Math.min(c.value, gross);
      couponName = c.name;
    }
  }
  const manual = POS.discount.on && POS.discount.value > 0
    ? (POS.discount.type === 'percent' ? Math.floor(gross * clamp(POS.discount.value, 0, 100) / 100) : Math.min(POS.discount.value, gross))
    : 0;
  const after = Math.max(0, gross - gradeDisc - couponDisc - manual);
  const maxPts = cust ? Math.min(cust.points, after) : 0;
  const pts = clamp(Math.round(POS.pointsUsed || 0), 0, maxPts);
  const total = after - pts;
  const pset = DB.points;
  const earnOk = total >= (pset.minAmount || 0) && !(pset.exclude || []).includes(POS.method);
  const earned = earnOk ? Math.floor(total * (pset.rate || 0) / 100) : 0;
  return { cust, grade, gross, gradeDisc, couponDisc, couponName, manual, after, maxPts, pts, total, earned, count: POS.cart.reduce((a, i) => a + i.qty, 0) };
}

function addPosItem(type, refId, name, price) {
  const same = POS.cart.find(i => i.type === type && i.refId === refId && !i.usePass);
  if (same) { same.qty++; return; }
  POS.cart.push({ uid: uid('it'), type, refId: refId || null, name, price: Number(price) || 0, qty: 1, usePass: false, passCpId: null });
}

TABS.pay = () => {
  const tab = S.payTab;
  const cust = posCustomer();
  const calc = posCalc();
  let body = '';
  if (tab === 'service') {
    if (!DB.services.length) body = `<div class="empty sm"><p>등록된 시술이 없어요.<br>서비스 관리에서 먼저 추가해 주세요.</p><div class="row-btn"><button class="btn soft-blue sm" data-act="open-services">서비스 관리</button></div></div>`;
    else body = `<div class="pos-grid">${DB.services.map(s => {
      const n = POS.cart.filter(i => i.type === 'service' && i.refId === s.id && !i.usePass).reduce((a, i) => a + i.qty, 0);
      return `<button class="pos-item ${n ? 'on' : ''}" data-act="pos-add" data-type="service" data-id="${s.id}">
        ${n ? `<span class="cnt">${n}</span>` : ''}
        <b>${e(s.name)}</b><span>${e(s.cat)} · ${s.min}분</span><span class="pp">${won(s.price)}</span>
      </button>`;
    }).join('')}</div>`;
  } else if (tab === 'product') {
    if (!DB.products.length) body = `<div class="empty sm"><p>등록된 상품이 없어요.<br>상품은 재고 관리에서 추가할 수 있어요.</p><div class="row-btn"><button class="btn soft-blue sm" data-act="open-inventory">재고 관리</button></div></div>`;
    else body = `<div class="pos-grid">${DB.products.map(p => {
      const n = POS.cart.filter(i => i.type === 'product' && i.refId === p.id).reduce((a, i) => a + i.qty, 0);
      return `<button class="pos-item ${n ? 'on' : ''}" data-act="pos-add" data-type="product" data-id="${p.id}">
        ${n ? `<span class="cnt">${n}</span>` : ''}
        <b>${e(p.name)}</b><span>상품</span><span class="pp">${won(p.price)}</span>
      </button>`;
    }).join('')}</div>`;
  } else {
    if (!DB.passes.length) body = `<div class="empty sm"><p>등록된 회원권이 없어요.<br>회원권 관리에서 상품을 등록하면 여기서 바로 판매할 수 있어요.</p><div class="row-btn"><button class="btn soft-blue sm" data-act="open-passes">회원권 관리</button></div></div>`;
    else body = `<div class="pos-grid">${DB.passes.map(p => {
      const n = POS.cart.filter(i => i.type === 'pass' && i.refId === p.id).reduce((a, i) => a + i.qty, 0);
      return `<button class="pos-item ${n ? 'on' : ''}" data-act="pos-add" data-type="pass" data-id="${p.id}">
        ${n ? `<span class="cnt">${n}</span>` : ''}
        <b>${e(p.name)}</b><span>${p.sessions}회 · ${p.validDays || 90}일</span><span class="pp">${won(p.price)}</span>
      </button>`;
    }).join('')}</div>`;
  }

  return `
  <div class="topbar">
    <h1>POS 결제</h1>
    <div class="acts"><button class="btn sm line" data-act="new-customer">${icon('plus')}고객</button></div>
  </div>
  <div class="pos-wrap" style="padding-top:2px">
    <button class="pos-cust" style="margin:0 0 12px;width:100%" data-act="pick-customer">
      ${cust ? avatar(cust.name, 'sm') : `<span class="avatar sm a2" aria-hidden="true">${POS.walkin ? 'ㄴ' : '?'}</span>`}
      <span class="w">
        <b>${cust ? e(cust.name) + ' ' + gradePill(gradeOf(cust)) : POS.walkin ? '워크인 고객' : '고객을 선택해 주세요'}</b>
        <p>${cust ? `${won(cust.points)} 보유 · 방문 ${custAgg(cust.id).visits}회` : POS.walkin ? '이름 없이 결제해요' : '눌러서 고객을 고르거나 워크인으로 결제'}</p>
      </span>
      ${icon('chev', 'chev')}
    </button>
    <div class="seg">
      <button class="${tab === 'service' ? 'on' : ''}" data-act="pos-tab" data-t="service">시술</button>
      <button class="${tab === 'product' ? 'on' : ''}" data-act="pos-tab" data-t="product">상품</button>
      <button class="${tab === 'pass' ? 'on' : ''}" data-act="pos-tab" data-t="pass">회원권</button>
    </div>
    ${body}
    <div style="height:14px"></div>
    <div class="cartbar">
      <div class="w">
        <small>${calc.count ? `담은 ${calc.count}개 · 할인 ${won(calc.gradeDisc + calc.couponDisc + calc.manual)}` : '아직 담은 내역이 없어요'}</small>
        <b>${won(calc.total)}</b>
      </div>
      <button class="btn main" data-act="open-checkout" ${calc.count ? '' : 'disabled'}>결제하기</button>
    </div>
  </div>`;
};

ACT['pos-tab'] = el => { S.payTab = el.dataset.t; draw(); };
ACT['pos-add'] = el => {
  const type = el.dataset.type, id = el.dataset.id;
  let it;
  if (type === 'service') { const s = svcById(id); if (!s) return; it = [s.name, s.price]; }
  else if (type === 'product') { const p = DB.products.find(x => x.id === id); if (!p) return; it = [p.name, p.price]; }
  else { const p = passById(id); if (!p) return; it = [p.name, p.price]; }
  addPosItem(type, id, it[0], it[1]);
  toast(`${it[0]} 담았어요`);
  draw();
};
ACT['open-checkout'] = () => showCheckout();
ACT['checkout-close'] = () => closeSheet();
ACT['open-services'] = () => openSub('services');
ACT['open-inventory'] = () => openSub('inventory');
ACT['open-passes'] = () => openSub('passes');

function showCheckout() {
  const html = `<div class="sh-head"><h2>결제</h2><button class="ib" type="button" data-act="checkout-close" aria-label="닫기">${icon('x')}</button></div>` + checkoutHtml();
  const dlg = $('#dlg');
  const wasOpen = dlg.open && $('#sheet').dataset.k === 'checkout';
  const st = wasOpen ? $('#sheet').scrollTop : 0;
  $('#sheet').dataset.k = 'checkout';
  $('#sheet').innerHTML = html;
  sheetSubmit = null;
  if (!dlg.open) dlg.showModal();
  $('#sheet').scrollTop = st;
  bindPaySlider();
}

function checkoutHtml() {
  const c = posCalc();
  const cust = c.cust;
  const grade = c.grade;
  const passesOfCust = cust ? DB.customerPasses.filter(cp => cp.customerId === cust.id && cp.remaining > 0) : [];
  const couponsOfCust = cust ? DB.issued.filter(x => x.customerId === cust.id && !x.used).map(x => ({ x, c: DB.coupons.find(k => k.id === x.couponId) })).filter(o => o.c && o.c.active) : [];
  const applied = couponsOfCust.find(o => o.x.id === POS.couponIssueId);

  const itemRows = POS.cart.map(it => {
    const canPass = it.type === 'service' && passesOfCust.length > 0;
    const cp = it.usePass ? DB.customerPasses.find(p => p.id === it.passCpId) : null;
    return `<div class="cart-item">
      <div class="w">
        <b>${e(it.name)}${it.type === 'pass' ? ' <span class="pill blue">회원권</span>' : ''}</b>
        <p>${it.usePass && cp ? `회원권 1회 차감 · ${e(cp.name)} (남은 ${cp.remaining}회)` : `${won(it.price)} × ${it.qty}`}</p>
        ${canPass ? `<button class="pass-tag" data-act="pos-pass" data-uid="${it.uid}">${it.usePass ? icon('check') + '회원권 사용 해제' : icon('ticket') + '회원권 1회 사용'}</button>` : ''}
      </div>
      ${it.usePass ? `<span class="amt">0원</span>` : `<span class="amt">${won(it.price * it.qty)}</span>`}
      <div class="qty">
        ${it.qty > 1 ? `<button data-act="pos-qty" data-uid="${it.uid}" data-n="-1" aria-label="줄이기">${icon('minus')}</button>` : ''}
        <span>${it.qty}</span>
        <button data-act="pos-qty" data-uid="${it.uid}" data-n="1" aria-label="늘리기">${icon('plus')}</button>
        ${it.qty === 1 ? `<button data-act="pos-remove" data-uid="${it.uid}" aria-label="삭제">${icon('trash')}</button>` : ''}
      </div>
    </div>`;
  }).join('');

  return `
    <div class="card flat" style="margin-top:12px;box-shadow:none;background:var(--soft);display:flex;align-items:center;gap:11px">
      ${cust ? avatar(cust.name, 'sm') : `<span class="avatar sm a2" aria-hidden="true">${POS.walkin ? 'ㄴ' : '?'}</span>`}
      <div style="flex:1;min-width:0">
        <b style="font-size:.95rem">${cust ? e(cust.name) + ' ' + gradePill(gradeOf(cust)) : POS.walkin ? '워크인 고객' : '고객 미선택'}</b>
        <p class="tiny muted">${cust ? `${won(cust.points)} 보유 · ${gradeOf(cust).name}${grade && grade.discount ? ' ' + grade.discount + '% 할인' : ''}` : '고객을 고르면 등급 할인·포인트·쿠폰을 쓸 수 있어요'}</p>
      </div>
      <button class="btn xs line" data-act="pick-customer">변경</button>
    </div>

    ${POS.cart.length ? `<div style="margin-top:8px">${itemRows}</div>` : `<div class="empty sm"><p>아직 담은 시술이 없어요.<br>결제 화면에서 시술을 골라 주세요.</p></div>`}

    <div class="sec" style="margin-top:8px">
      <div class="sum-line"><span>시술·상품 금액</span><b>${won(c.gross)}</b></div>
      ${cust && grade && grade.discount ? `<div class="sum-line minus"><span>등급 할인 (${e(grade.name)} ${grade.discount}%) <button class="pill ${POS.gradeDisc ? 'green' : 'line'}" data-act="pos-grade-disc">${POS.gradeDisc ? '적용 중' : '적용 안 함'}</button></span><b>${POS.gradeDisc ? '-' + won(c.gradeDisc) : '0원'}</b></div>` : ''}
      <div class="sum-line minus"><span>쿠폰 <button class="pill ${applied ? 'green' : 'line'}" data-act="pos-coupon">${applied ? e(applied.c.name) + ' ✕' : couponsOfCust.length ? '쿠폰 선택' : '쿠폰 없음'}</button></span><b>${c.couponDisc ? '-' + won(c.couponDisc) : '0원'}</b></div>
      <div class="sum-line minus"><span>포인트 사용 ${cust ? `<em class="tiny muted" style="font-style:normal">보유 ${num(cust.points)}P</em>` : ''}</span>
        <span style="display:flex;gap:6px;align-items:center">
          <input class="pt" type="number" inputmode="numeric" min="0" max="${c.maxPts}" step="100" value="${c.pts}" data-chg="pos-points" ${cust ? '' : 'disabled'} aria-label="포인트 사용">
          ${cust && cust.points ? `<button class="pill blue" data-act="pos-points-all">전액</button>` : ''}
        </span>
      </div>
      <div class="sum-line minus"><span>직접 할인 <button class="pill ${POS.discount.on ? 'green' : 'line'}" data-act="pos-disc-toggle">${POS.discount.on ? '적용 중' : '추가'}</button></span>
        <span style="display:flex;gap:6px;align-items:center">
          ${POS.discount.on ? `<button class="pill blue" data-act="pos-disc-type">${POS.discount.type === 'percent' ? '%' : '원'}</button><input class="pt" type="number" inputmode="numeric" min="0" value="${POS.discount.value || ''}" placeholder="0" data-chg="pos-disc" aria-label="직접 할인">` : `<b>0원</b>`}
        </span>
      </div>
      <div class="sum-line total"><span>결제 금액</span><b>${won(c.total)}</b></div>
      <p class="hint" style="text-align:right;margin-top:0">${c.earned ? `적립 예정 ${num(c.earned)}P` : (DB.points.minAmount && c.total < DB.points.minAmount ? `${num(DB.points.minAmount)}원 이상 결제 시 포인트 적립` : '')}</p>
    </div>

    <div class="sec">
      <h3>결제 수단</h3>
      <div class="seg">
        ${[['card', '카드'], ['cash', '현금'], ['transfer', '계좌이체']].map(([k, lb]) => `<button class="${POS.method === k ? 'on' : ''}" data-act="pos-method" data-m="${k}">${lb}</button>`).join('')}
      </div>
    </div>

    <div class="pay-slide ${POS.cart.length ? '' : 'off'}" id="paySlide" role="button" tabindex="0" aria-label="밀어서 결제하기">
      <div class="fill" id="payFill"></div>
      <div class="track">${POS.cart.length ? '밀어서 결제하기' : '담은 내역이 없어요'}</div>
      <div class="knob" id="payKnob"><span class="hintarrow">${icon('chev')}</span></div>
    </div>
    <p class="hint" style="text-align:center">${c.total === 0 && POS.cart.length ? '포인트·회원권으로 전액 결제돼요.' : '밀면 바로 결제되고 매출에 기록돼요.'}</p>
  `;
}

ACT['pos-qty'] = el => {
  const it = POS.cart.find(i => i.uid === el.dataset.uid);
  if (!it) return;
  it.qty += Number(el.dataset.n);
  if (it.qty <= 0) POS.cart = POS.cart.filter(i => i.uid !== it.uid);
  draw(); showCheckout();
};
ACT['pos-remove'] = el => { POS.cart = POS.cart.filter(i => i.uid !== el.dataset.uid); draw(); showCheckout(); };
ACT['pos-pass'] = el => {
  const it = POS.cart.find(i => i.uid === el.dataset.uid);
  if (!it) return;
  if (it.usePass) { it.usePass = false; it.passCpId = null; }
  else {
    const cust = posCustomer();
    const cp = cust ? DB.customerPasses.find(x => x.customerId === cust.id && x.remaining > 0) : null;
    if (!cp) { toast('사용할 수 있는 회원권이 없어요'); return; }
    it.usePass = true; it.passCpId = cp.id;
  }
  POS.pointsUsed = 0; draw(); showCheckout();
};
ACT['pos-grade-disc'] = () => { POS.gradeDisc = !POS.gradeDisc; POS.pointsUsed = 0; showCheckout(); };
ACT['pos-disc-toggle'] = () => { POS.discount.on = !POS.discount.on; if (!POS.discount.on) POS.discount.value = 0; POS.pointsUsed = 0; showCheckout(); };
ACT['pos-disc-type'] = () => { POS.discount.type = POS.discount.type === 'percent' ? 'amount' : 'percent'; POS.discount.value = 0; showCheckout(); };
ACT['pos-points-all'] = () => { const c = posCalc(); POS.pointsUsed = c.maxPts; showCheckout(); };
ACT['pos-method'] = el => { POS.method = el.dataset.m; showCheckout(); };
CHG['pos-points'] = el => { POS.pointsUsed = clamp(Math.round(Number(el.value) || 0), 0, posCalc().maxPts); showCheckout(); };
CHG['pos-disc'] = el => { const max = POS.discount.type === 'percent' ? 100 : 99999999; POS.discount.value = clamp(Math.round(Number(el.value) || 0), 0, max); showCheckout(); };
ACT['pos-coupon'] = () => {
  const cust = posCustomer();
  if (!cust) { toast('고객을 먼저 골라 주세요'); return; }
  const list = DB.issued.filter(x => x.customerId === cust.id && !x.used).map(x => ({ x, c: DB.coupons.find(k => k.id === x.couponId) })).filter(o => o.c && o.c.active);
  const body = list.length ? `<div class="list" style="margin-top:12px">
      ${list.map(({ x, c }) => `<button class="row" data-act="pos-coupon-pick" data-id="${x.id}">
        <span class="ri amber">${icon('coupon')}</span>
        <span class="w"><b>${e(c.name)}</b><p>${c.type === 'percent' ? c.value + '% 할인' : won(c.value) + ' 할인'} · ${won(c.minAmount || 0)} 이상 · ${c.validUntil}까지</p></span>
        ${POS.couponIssueId === x.id ? `<span class="pill blue">선택됨</span>` : ''}
      </button>`).join('')}
    </div>
    <div class="ft"><button class="btn" data-act="pos-coupon-pick" data-id="">쿠폰 사용 안 함</button><button class="btn main" data-act="checkout-back">결제로 돌아가기</button></div>`
    : `<p class="lead">이 고객이 쓸 수 있는 쿠폰이 없어요. 쿠폰 관리에서 발급할 수 있어요.</p>
       <div class="ft"><button class="btn" data-act="checkout-back">결제로 돌아가기</button><button class="btn main" data-act="pos-coupon-go">쿠폰 관리</button></div>`;
  openSheet('쿠폰 선택', body);
};
ACT['pos-coupon-pick'] = el => { POS.couponIssueId = el.dataset.id || null; POS.pointsUsed = 0; showCheckout(); };
ACT['checkout-back'] = () => showCheckout();
ACT['pos-coupon-go'] = () => { closeSheet(); openSub('coupons'); };

/* 결제: 고객 고르기 */
ACT['pick-customer'] = () => openCustomerPicker('pay');
ACT['pick-cust'] = el => {
  const id = el.dataset.id;
  if (id === '__walkin') { POS.customerId = null; POS.walkin = true; POS.pointsUsed = 0; POS.couponIssueId = null; }
  else { POS.customerId = id; POS.walkin = false; POS.pointsUsed = 0; POS.couponIssueId = null; }
  closeSheet(); draw();
  if ($('#dlg').dataset.return === 'checkout' || POS.cart.length) showCheckout();
};
function openCustomerPicker(forWhat) {
  S.pickerQ = '';
  const body = `
    <div class="find" style="margin-top:12px">${icon('find')}<input type="search" data-inp="picker-q" placeholder="이름, 전화번호 검색" enterkeyhint="search"></div>
    <div id="pickerList">${pickerListHtml()}</div>
    <div class="ft"><button class="btn" data-act="new-customer">${icon('plus')}새 고객 추가</button><button class="btn main" data-act="sheet-close">닫기</button></div>`;
  $('#dlg').dataset.return = forWhat === 'pay' ? 'checkout' : '';
  openSheet('고객 선택', body);
}
function pickerListHtml() {
  const q = S.pickerQ.trim().toLowerCase();
  let cs = DB.customers.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (q) cs = cs.filter(c => (c.name + ' ' + (c.phone || '')).toLowerCase().includes(q));
  return `<div class="list" style="margin-top:10px">
    <button class="row" data-act="pick-cust" data-id="__walkin">
      <span class="avatar sm a2" aria-hidden="true">ㄴ</span>
      <span class="w"><b>워크인 고객</b><p>고객 정보 없이 결제해요</p></span>
      ${icon('chev', 'chev')}
    </button>
    ${cs.map(c => { const g = gradeOf(c); const a = custAgg(c.id); return `<button class="row" data-act="pick-cust" data-id="${c.id}">
      ${avatar(c.name, 'sm')}
      <span class="w"><b>${e(c.name)} ${gradePill(g)}</b><p>${phoneFmt(c.phone)}${c.phone ? ' · ' : ''}방문 ${a.visits}회 · ${won(c.points)}</p></span>
      ${icon('chev', 'chev')}
    </button>`; }).join('')}
  </div>${cs.length ? '' : '<p class="hint" style="text-align:center;padding:14px 0">찾는 고객이 없어요. 아래에서 새 고객을 추가해 보세요.</p>'}`;
}
INP['picker-q'] = el => { S.pickerQ = el.value; const b = $('#pickerList'); if (b) b.innerHTML = pickerListHtml(); };

/* 새 고객 추가 */
ACT['new-customer'] = () => openCustomerForm();
function openCustomerForm() {
  openSheet('고객 추가', `
    <form id="shf" novalidate>
      <label class="f"><span>이름</span><input name="name" placeholder="예) 김민지" autocomplete="off"></label>
      <label class="f"><span>전화번호</span><input name="phone" type="tel" inputmode="tel" placeholder="010-0000-0000"></label>
      <label class="f"><span>유입 채널</span>
        <select name="channel">${['매장', '인스타그램', '네이버', '지인소개', '워크인', '예약'].map(c => `<option>${c}</option>`).join('')}</select>
      </label>
      <label class="f"><span>메모</span><textarea name="memo" placeholder="모발 상태, 선호 스타일 등"></textarea></label>
      <div class="ft"><button type="button" class="btn" data-act="sheet-close">취소</button><button type="submit" class="btn main">저장</button></div>
    </form>`, fd => {
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('이름을 넣어 주세요'); return false; }
    const c = { id: uid('c'), name, phone: String(fd.get('phone') || '').trim(), channel: fd.get('channel') || '매장', memo: String(fd.get('memo') || '').trim(), points: 0, createdAt: Date.now(), gradeManual: null };
    DB.customers.unshift(c);
    save(); toast('고객을 추가했어요');
    // 결제 중이었다면 새 고객을 바로 선택
    if (S.tab === 'pay') { POS.customerId = c.id; POS.walkin = false; }
    draw();
    if (S.tab === 'pay' && POS.cart.length) showCheckout();
  });
}

/* 결제 실행 */
let paying = false;
function doPay() {
  if (paying) return;
  const c = posCalc();
  if (!POS.cart.length) { toast('담긴 내역이 없어요'); haptic('error'); return; }
  paying = true;
  const cust = c.cust;
  const pay = {
    id: uid('p'), at: nowISO(), date: todayStr(),
    customerId: cust ? cust.id : null, customerName: cust ? cust.name : '워크인 고객',
    items: POS.cart.map(it => ({ type: it.type, name: it.name, price: it.usePass ? 0 : it.price, qty: it.qty, refId: it.refId, usePass: !!it.usePass })),
    gross: c.gross, discount: c.gradeDisc + c.couponDisc + c.manual, gradeDiscount: c.gradeDisc, couponDiscount: c.couponDisc, manualDiscount: c.manual,
    pointsUsed: c.pts, couponIssueId: POS.couponIssueId || null, total: c.total, method: POS.method, pointsEarned: c.earned,
    bookingId: POS.fromBooking || null, passUse: [],
  };
  // 회원권 차감
  POS.cart.forEach(it => {
    if (it.usePass && it.passCpId) {
      const cp = DB.customerPasses.find(p => p.id === it.passCpId);
      if (cp && cp.remaining > 0) { cp.remaining--; pay.passUse.push({ cpId: cp.id, name: cp.name }); }
    }
  });
  // 회원권 판매 → 잔여 회원권 생성
  if (cust) POS.cart.forEach(it => {
    if (it.type === 'pass' && it.refId) {
      const pd = passById(it.refId);
      if (pd) for (let i = 0; i < it.qty; i++) {
        const today = todayStr();
        DB.customerPasses.push({ id: uid('cps'), customerId: cust.id, passId: pd.id, name: pd.name, total: pd.sessions, remaining: pd.sessions, soldAt: today, expires: addDays(today, pd.validDays || 90) });
      }
    }
  });
  // 쿠폰 사용 처리
  if (cust && POS.couponIssueId) {
    const iss = DB.issued.find(x => x.id === POS.couponIssueId && x.customerId === cust.id && !x.used);
    if (iss) { iss.used = true; iss.usedAt = Date.now(); iss.paymentId = pay.id; }
  }
  // 포인트
  if (cust) cust.points = Math.max(0, (cust.points || 0) + c.earned - c.pts);
  // 예약 연결
  if (POS.fromBooking) {
    const b = DB.bookings.find(x => x.id === POS.fromBooking);
    if (b) { b.status = 'done'; b.paymentId = pay.id; pay.bookingId = b.id; }
  }
  DB.payments.unshift(pay);
  DB.checklist.sale = true;
  save();
  paying = false;
  closeSheet();
  resetPOS();
  haptic('confirm');
  draw();
  showDone(pay);
}

function showDone(pay) {
  $('#doneWrap').innerHTML = `<div class="done-card">
    ${chari(92, 'happy')}
    <h2>결제가 완료됐어요</h2>
    <div class="amt">${won(pay.total)}</div>
    <p class="sub">${e(pay.customerName)}님 · ${PAY_M[pay.method] || '카드'}${pay.discount ? ' · 할인 ' + won(pay.discount) : ''}</p>
    ${pay.pointsEarned ? `<div class="point">${icon('diamond')} ${num(pay.pointsEarned)}P 적립됐어요</div>` : ''}
    <div class="row-btn"><button class="btn" data-act="done-home">홈으로</button><button class="btn main" data-act="done-close">확인</button></div>
  </div>`;
  $('#doneWrap').hidden = false;
}
ACT['done-close'] = () => { $('#doneWrap').hidden = true; };
ACT['done-home'] = () => { $('#doneWrap').hidden = true; goTab('home'); };

/* 밀어서 결제 */
let payDrag = null;
function bindPaySlider() {
  const el = $('#paySlide');
  if (!el) return;
  const knob = $('#payKnob'), fill = $('#payFill');
  const enabled = !el.classList.contains('off');
  let lastTick = 0;
  const maxX = () => el.getBoundingClientRect().width - knob.getBoundingClientRect().width - 8;
  const setX = x => { const m = maxX(); const v = clamp(x, 0, m); knob.style.transform = `translateX(${v}px)`; if (fill) fill.style.width = `${v + 54}px`; return v / (m || 1); };
  const release = () => { knob.style.transition = 'transform .22s cubic-bezier(.22,1,.36,1)'; knob.style.transform = 'translateX(0)'; if (fill) fill.style.width = '0'; payDrag = null; setTimeout(() => { if (knob) knob.style.transition = ''; }, 240); };
  const down = ev => {
    if (!enabled) { toast('담긴 내역이 없어요'); return; }
    ev.preventDefault();
    payDrag = { startX: ev.clientX, moved: 0, t0: Date.now() };
    knob.style.transition = 'none';
    try { el.setPointerCapture(ev.pointerId); } catch (_) {}
  };
  const move = ev => {
    if (!payDrag) return;
    const dx = ev.clientX - payDrag.startX;
    payDrag.moved = dx;
    const p = setX(dx);
    const now = Date.now();
    if (now - lastTick > 90 && p > 0.15) { lastTick = now; haptic('tap'); }
    if (p >= 0.88) {
      const ok = payDrag; payDrag = null;
      try { el.releasePointerCapture(ev.pointerId); } catch (_) {}
      doPay();
    }
  };
  const up = ev => {
    if (!payDrag) return;
    if (payDrag.moved < 6 && Date.now() - payDrag.t0 < 350) toast('오른쪽으로 밀어서 결제해 주세요');
    release();
  };
  el.onpointerdown = down;
  el.onpointermove = move;
  el.onpointerup = up;
  el.onpointercancel = up;
  el.onkeydown = ev => { if ((ev.key === 'Enter' || ev.key === ' ') && enabled) { ev.preventDefault(); doPay(); } };
}

/* ═══════════════════════════════════════════════════════════
   고객
   ═══════════════════════════════════════════════════════════ */
TABS.cust = () => {
  const sortLabel = { recent: '최신순', name: '이름순', spend: '결제 많은 순' }[S.custSort];
  const gradeChips = [{ id: 'all', name: '전체' }, ...DB.grades.slice().sort((a, b) => gradeScore(b) - gradeScore(a)).map(g => ({ id: g.id, name: g.name }))];
  return `
  <div class="topbar">
    <h1>고객 관리</h1>
    <div class="acts">
      <button class="btn sm line" data-act="sample-load">${icon('download')}가져오기</button>
      <button class="btn sm main" data-act="new-customer">${icon('plus')}고객</button>
    </div>
  </div>
  <div style="padding:2px 18px 8px">
    <div class="find">${icon('find')}<input type="search" data-inp="cust-q" value="${e(S.custQ)}" placeholder="이름, 전화번호 검색" enterkeyhint="search"></div>
  </div>
  <div style="padding:0 18px 8px;display:flex;gap:8px;align-items:center">
    <div class="chips" style="flex:1;min-width:0">
      ${gradeChips.map(g => `<button class="chip ${S.custGrade === g.id ? 'on' : ''}" data-act="cust-grade" data-g="${g.id}">${e(g.name)}</button>`).join('')}
    </div>
  </div>
  <div style="padding:0 18px 4px;display:flex;justify-content:flex-end">
    <button class="tiny muted" data-act="cust-sort-open" style="font-weight:700;padding:4px 2px">${sortLabel} ▾</button>
  </div>
  <div id="custList" style="padding:4px 18px calc(28px + var(--bot))">${customerListHtml()}</div>`;
};

function customerListHtml() {
  const q = S.custQ.trim().toLowerCase();
  let cs = DB.customers.slice();
  if (q) cs = cs.filter(c => (c.name + ' ' + (c.phone || '') + ' ' + (c.memo || '')).toLowerCase().includes(q));
  if (S.custGrade !== 'all') cs = cs.filter(c => gradeOf(c).id === S.custGrade);
  if (S.custSort === 'recent') cs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  else if (S.custSort === 'name') cs.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  else cs.sort((a, b) => custAgg(b.id).total - custAgg(a.id).total);

  if (!DB.customers.length) {
    return `<div class="card empty">
      ${chari(58)}
      <h3>등록된 고객이 없어요</h3>
      <p>고객을 추가하거나 샘플 데이터를 불러와<br>관리를 시작해 보세요.</p>
      <div class="row-btn"><button class="btn main" data-act="new-customer">${icon('plus')}고객 추가</button><button class="btn line" data-act="sample-load">샘플 불러오기</button></div>
    </div>`;
  }
  if (!cs.length) {
    return `<div class="card empty sm"><h3>찾는 고객이 없어요</h3><p>다른 검색어나 등급으로 찾아보세요.</p></div>`;
  }
  return `<div class="list">${cs.map(c => {
    const g = gradeOf(c); const a = custAgg(c.id);
    return `<button class="row" data-act="cust-open" data-id="${c.id}">
      ${avatar(c.name)}
      <span class="w"><b>${e(c.name)} ${gradePill(g)}</b><p>${phoneFmt(c.phone) || '전화번호 없음'} · 방문 ${a.visits}회 · ${wonShort(a.total)}</p></span>
      ${icon('chev', 'chev')}
    </button>`;
  }).join('')}</div>`;
}
INP['cust-q'] = el => { S.custQ = el.value; const b = $('#custList'); if (b) b.innerHTML = customerListHtml(); };
ACT['cust-grade'] = el => { S.custGrade = el.dataset.g; draw(); };
ACT['cust-sort-open'] = () => {
  openSheet('정렬', `<div class="list" style="margin-top:12px">
    ${[['recent', '최신순', '최근에 등록한 고객부터'], ['name', '이름순', '이름 가나다 순'], ['spend', '결제 많은 순', '누적 결제 금액이 큰 고객부터']].map(([k, t, s]) =>
      `<button class="row" data-act="cust-sort" data-s="${k}"><span class="w"><b>${t}</b><p>${s}</p></span>${S.custSort === k ? `<span class="pill blue">선택됨</span>` : ''}</button>`).join('')}
  </div>`);
};
ACT['cust-sort'] = el => { S.custSort = el.dataset.s; closeSheet(); draw(); };
ACT['cust-open'] = el => openSub('cust', { id: el.dataset.id });

ACT['sample-load'] = () => {
  const hasData = DB.customers.length || DB.bookings.length || DB.payments.length;
  if (!hasData) { loadSample(); applyPrefs(); toast('샘플 데이터를 불러왔어요'); draw(); return; }
  openSheet('샘플 데이터 불러오기', `
    <p class="lead">지금 저장된 고객·예약·결제·경비 기록이 샘플 데이터로 바뀌어요. 매장 정보와 설정은 그대로 남습니다.</p>
    <div class="ft"><button class="btn" data-act="sheet-close">취소</button><button class="btn main" data-act="sample-yes">샘플 불러오기</button></div>`);
};
ACT['sample-yes'] = () => { closeSheet(); loadSample(); applyPrefs(); toast('샘플 데이터를 불러왔어요'); draw(); };

/* 고객 상세 (서브 페이지) */
PAGES.cust = {
  title: p => { const c = custById(p.id); return c ? c.name : '고객'; },
  right: p => `<button class="ib r" data-act="cust-edit" data-id="${p.id}" aria-label="수정">${icon('edit')}</button>`,
  render(p) {
    const c = custById(p.id);
    if (!c) return `<div class="page"><div class="empty"><h3>고객을 찾을 수 없어요</h3></div></div>`;
    const g = gradeOf(c); const a = custAgg(c.id);
    const ps = paymentsOf(c.id);
    const cps = DB.customerPasses.filter(x => x.customerId === c.id);
    const coupons = DB.issued.filter(x => x.customerId === c.id).map(x => ({ x, cp: DB.coupons.find(k => k.id === x.couponId) })).filter(o => o.cp);
    return `
    <div class="page">
      <div class="card" style="display:flex;align-items:center;gap:14px">
        ${avatar(c.name)}
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:7px"><b style="font-size:1.12rem;letter-spacing:-.03em">${e(c.name)}</b>${gradePill(g)}</div>
          <p class="tiny muted" style="margin-top:2px">${phoneFmt(c.phone) || '전화번호 없음'} · ${ymd(new Date(c.createdAt))} 등록${c.channel ? ' · ' + e(c.channel) : ''}</p>
        </div>
      </div>
      <div class="grid2" style="margin-top:10px">
        <div class="metric"><small>방문</small><b>${a.visits}회</b><p>${a.lastVisit ? '최근 ' + dayShort(a.lastVisit) : '아직 방문 전'}</p></div>
        <div class="metric"><small>누적 결제</small><b>${wonShort(a.total)}</b><p>객단가 ${a.visits ? wonShort(Math.round(a.total / a.visits)) : '—'}</p></div>
        <div class="metric"><small>보유 포인트</small><b>${num(c.points)}P</b><p>${DB.points.rate}% 적립</p></div>
        <div class="metric"><small>잔여 회원권</small><b>${cps.reduce((s, x) => s + x.remaining, 0)}회</b><p>${cps.length ? cps.length + '개 보유' : '없음'}</p></div>
      </div>
      <div class="card" style="margin-top:10px">
        <div style="display:flex;align-items:center;justify-content:space-between"><b class="tiny muted" style="font-weight:700">메모</b><button class="tiny" style="color:var(--main);font-weight:700" data-act="cust-memo" data-id="${c.id}">수정</button></div>
        <p style="margin-top:6px;font-size:.9rem;line-height:1.6;white-space:pre-line">${e(c.memo || '메모가 없어요. 모발 상태나 선호 스타일을 적어 두세요.')}</p>
      </div>
      <div class="row-btn" style="margin-top:12px">
        <button class="btn soft-blue" data-act="cust-book" data-id="${c.id}">${icon('cal')}예약 잡기</button>
        <button class="btn main" data-act="cust-pay" data-id="${c.id}">${icon('card')}결제하기</button>
      </div>

      ${cps.length ? `<div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>잔여 회원권</h2></div>
      <div class="list">${cps.map(x => `<div class="row">
        <span class="ri green">${icon('ticket')}</span>
        <span class="w"><b>${e(x.name)}</b><p>${x.expires}까지 · 판매 ${x.soldAt}</p></span>
        <span class="r"><b>${x.remaining}</b>/${x.total}회</span>
      </div>`).join('')}</div>` : ''}

      ${coupons.length ? `<div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>쿠폰</h2></div>
      <div class="list">${coupons.map(({ x, cp }) => `<div class="row">
        <span class="ri amber">${icon('coupon')}</span>
        <span class="w"><b>${e(cp.name)}</b><p>${cp.type === 'percent' ? cp.value + '%' : won(cp.value)} 할인 · ${cp.validUntil}까지</p></span>
        <span class="pill ${x.used ? 'line' : 'green'}">${x.used ? '사용함' : '사용 가능'}</span>
      </div>`).join('')}</div>` : ''}

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>방문 이력</h2><span class="tiny muted">${ps.length}건</span></div>
      ${ps.length ? `<div class="list">${ps.map(pp => `<button class="row" data-act="pay-open" data-id="${pp.id}">
        <span class="ri soft">${icon('receipt')}</span>
        <span class="w"><b>${e(payItemsLabel(pp))}</b><p>${dayLabel(isoDay(pp.at))} · ${PAY_M[pp.method] || '카드'}${pp.pointsEarned ? ' · +' + num(pp.pointsEarned) + 'P' : ''}</p></span>
        <span class="r">${won(pp.total)}</span>
      </button>`).join('')}</div>` : `<div class="card empty sm"><p>아직 방문 이력이 없어요.</p></div>`}

      <button class="btn danger full" style="margin-top:18px" data-act="cust-del" data-id="${c.id}">${icon('trash')}고객 삭제</button>
    </div>`;
  },
};

ACT['cust-memo'] = el => {
  const c = custById(el.dataset.id); if (!c) return;
  openSheet('메모 수정', `<form id="shf"><label class="f"><span>메모</span><textarea name="memo" placeholder="모발 상태, 선호 스타일, 알레르기 등">${e(c.memo || '')}</textarea></label>
    <div class="ft"><button type="button" class="btn" data-act="sheet-close">취소</button><button type="submit" class="btn main">저장</button></div></form>`, fd => {
    c.memo = String(fd.get('memo') || '').trim(); save(); toast('메모를 저장했어요'); draw();
  });
};
ACT['cust-edit'] = el => {
  const c = custById(el.dataset.id); if (!c) return;
  openSheet('고객 정보 수정', `<form id="shf" novalidate>
    <label class="f"><span>이름</span><input name="name" value="${e(c.name)}"></label>
    <label class="f"><span>전화번호</span><input name="phone" type="tel" value="${e(c.phone || '')}"></label>
    <label class="f"><span>유입 채널</span><select name="channel">${['매장', '인스타그램', '네이버', '지인소개', '워크인', '예약'].map(x => `<option ${c.channel === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label class="f"><span>등급</span><select name="grade">
      <option value="">자동 (결제 금액·횟수로 정해져요)</option>
      ${DB.grades.map(g => `<option value="${g.id}" ${c.gradeManual === g.id ? 'selected' : ''}>${e(g.name)}로 직접 지정</option>`).join('')}
    </select></label>
    <label class="f"><span>메모</span><textarea name="memo">${e(c.memo || '')}</textarea></label>
    <div class="ft"><button type="button" class="btn" data-act="sheet-close">취소</button><button type="submit" class="btn main">저장</button></div>
  </form>`, fd => {
    const nm = String(fd.get('name') || '').trim(); if (!nm) { toast('이름을 넣어 주세요'); return false; }
    c.name = nm; c.phone = String(fd.get('phone') || '').trim(); c.channel = fd.get('channel') || c.channel;
    c.gradeManual = fd.get('grade') || null; c.memo = String(fd.get('memo') || '').trim();
    save(); toast('고객 정보를 저장했어요'); draw();
  });
};
ACT['cust-del'] = el => {
  const c = custById(el.dataset.id); if (!c) return;
  openSheet('고객을 삭제할까요?', `<p class="lead">${e(c.name)} 고객과 메모·포인트·잔여 회원권·쿠폰이 삭제돼요. 결제 기록은 남습니다.</p>
    <div class="ft"><button class="btn" data-act="sheet-close">취소</button><button class="btn danger" data-act="cust-del-yes" data-id="${c.id}">삭제</button></div>`);
};
ACT['cust-del-yes'] = el => {
  const id = el.dataset.id;
  DB.customers = DB.customers.filter(c => c.id !== id);
  DB.issued = DB.issued.filter(x => x.customerId !== id);
  DB.customerPasses = DB.customerPasses.filter(x => x.customerId !== id);
  DB.bookings.forEach(b => { if (b.customerId === id) { b.customerId = null; } });
  save(); closeSheet(); toast('고객을 삭제했어요');
  if (S.sub === 'cust') backSub(); else draw();
};
ACT['cust-book'] = el => { S.bkDate = todayStr(); openBookingForm(null, { customerId: el.dataset.id }); };
ACT['cust-pay'] = el => {
  resetPOS(); POS.customerId = el.dataset.id; POS.walkin = false;
  goTab('pay');
  toast('결제 화면으로 옮겼어요');
};
ACT['pay-open'] = el => {
  const p = DB.payments.find(x => x.id === el.dataset.id); if (!p) return;
  openSheet('결제 내역', `
    <div class="card flat" style="margin-top:12px;box-shadow:none;background:var(--soft)">
      <div style="display:flex;justify-content:space-between;align-items:center"><b>${e(p.customerName)}</b><span class="pill blue">${PAY_M[p.method] || '카드'}</span></div>
      <p class="tiny muted" style="margin-top:2px">${dayLabel(isoDay(p.at))} ${timeLabel(isoDay(p.at))}</p>
      <div style="margin-top:10px">
        ${p.items.map(i => `<div class="kv"><span>${e(i.name)}${i.qty > 1 ? ' ×' + i.qty : ''}${i.usePass ? ' (회원권)' : ''}</span><b>${won(i.price * i.qty)}</b></div>`).join('')}
        ${p.discount ? `<div class="kv"><span>할인</span><b style="color:var(--red)">-${won(p.discount)}</b></div>` : ''}
        ${p.pointsUsed ? `<div class="kv"><span>포인트 사용</span><b style="color:var(--red)">-${won(p.pointsUsed)}</b></div>` : ''}
        <div class="kv"><span><b style="color:var(--ink)">결제 금액</b></span><b>${won(p.total)}</b></div>
        ${p.pointsEarned ? `<div class="kv"><span>적립 포인트</span><b>+${num(p.pointsEarned)}P</b></div>` : ''}
        ${p.bookingId ? `<div class="kv"><span>연결 예약</span><b>${(DB.bookings.find(b => b.id === p.bookingId) || {}).date || '예약'} ${timeLabel((DB.bookings.find(b => b.id === p.bookingId) || {}).time)}</b></div>` : ''}
      </div>
    </div>
    <div class="ft"><button class="btn" data-act="sheet-close">닫기</button></div>`);
};

/* ═══════════════════════════════════════════════════════════
   더보기
   ═══════════════════════════════════════════════════════════ */
const MORE_ADMIN = [
  ['stats', '통계 분석', '매출, 예약, 고객 추이', 'chart', ''],
  ['marketing', '마케팅 분석', 'RFM 세그먼트, 유입채널, 쿠폰, 리텐션', 'target', ''],
  ['ai', 'AI 예측 분석', '매출 예측, 이탈 감지, 수요 예측', 'ai', 'lock', '유료'],
  ['tax', '세무 관리', '부가세·종소세·인사이트 한곳에서', 'receipt', ''],
  ['expenses', '경비 관리', '지출 기록 및 카테고리별 분석', 'wallet', ''],
  ['services', '서비스 관리', '시술 메뉴 및 카테고리 설정', 'scissors', ''],
  ['inventory', '재고 관리', '재고 현황', 'box', ''],
  ['staff', '직원 관리', '재직중', 'user', ''],
  ['passes', '회원권 관리', '회원권 상품 및 판매 관리', 'ticket', ''],
  ['coupons', '쿠폰 관리', '쿠폰 생성, 발급, POS 적용', 'coupon', ''],
  ['points', '포인트 적립 설정', '적립률, 최소금액, 제외수단', 'diamond', ''],
  ['grades', '등급 설정', '이름·색·자동 승급·할인율', 'medal', ''],
  ['franchise', '프랜차이즈', '지점 통합 관리', 'building', ''],
];
const MORE_SETUP = [
  ['settings', '설정', '글씨 크기, 다크모드, 알림, 매장 정보', 'gear'],
  ['docs', '서류 관리', '사업자등록증·계약서 등 기록 보관', 'folder'],
  ['export', '데이터 내보내기', '고객·예약·매출 등 CSV로 받기', 'download'],
  ['naver', '네이버 예약 연동', '스마트플레이스 연동 관리', 'globe'],
  ['alimtalk', '알림톡 자동 발송', '예약·방문 안내 자동 발송 설정', 'chat'],
  ['callerid', '고객 전화 식별', '수신 전화 고객 자동 표시', 'phone'],
  ['guide', '사용 가이드', '기능별 상세 사용법', 'book'],
  ['feedback', '버그 신고·건의', '불편한 점·있으면 하는 기능', 'bug'],
  ['review', '앱 리뷰 남기기', '한 줄 응원이 큰 힘이 돼요', 'star'],
];

TABS.more = () => {
  const t = todayStr();
  const planD = Math.max(0, monthsBetweenDays(t, DB.plan.trialEnd));
  const totalDays = Math.max(1, monthsBetweenDays(DB.plan.trialStart, DB.plan.trialEnd));
  const usedDays = clamp(totalDays - planD, 0, totalDays);
  const todayBk = DB.bookings.filter(b => b.date === t && b.status !== 'canceled').length;
  const lowN = lowStock().length;
  const adminRows = MORE_ADMIN.map(([key, title, sub, ic, lock, tag]) => {
    let s = sub;
    if (key === 'inventory') s = lowN ? `부족 ${lowN}개 · 전체 ${DB.inventory.length}개` : `전체 ${DB.inventory.length}개 · 재고 정상`;
    if (key === 'staff') s = `재직중 ${activeStaff().length}명`;
    return `<button class="row" data-act="open-page" data-p="${key}">
      <span class="ri ${lock ? 'soft' : ''}">${icon(ic)}</span>
      <span class="w"><b>${title}</b><p>${s}</p></span>
      ${lock ? `<span class="pill amber" style="margin-right:2px">${tag || 'PRO'}</span>${icon('lock', 'lock')}` : ''}
      ${icon('chev', 'chev')}
    </button>`;
  }).join('');
  const setupRows = MORE_SETUP.map(([key, title, sub, ic]) =>
    `<button class="row" data-act="open-page" data-p="${key}">
      <span class="ri soft">${icon(ic)}</span>
      <span class="w"><b>${title}</b><p>${sub}</p></span>
      ${icon('chev', 'chev')}
    </button>`).join('');

  return `
  <div class="more-head">
    <div class="w">
      <small>매장</small>
      <h1>${e(DB.shop.name)}</h1>
      <p>${DB.plan.name} 플랜 · 무료체험 ${planD}일 남음</p>
    </div>
    <button class="trial" data-act="open-page" data-p="plan">체험 D-${planD}</button>
  </div>

  <div class="ref-card">
    <div class="top">
      <div class="w"><b>내 추천인 코드</b><p>친구도 나도 1개월 추가 무료</p></div>
      <span class="code">${e(DB.referrer)}</span>
    </div>
    <div class="row-btn">
      <button class="btn main sm" data-act="ref-share">${icon('share')}친구에게 공유</button>
      <button class="btn line sm" data-act="ref-copy">코드만 복사</button>
    </div>
  </div>

  <div style="padding:10px 18px 0">
    <button class="banner-row" data-act="open-online">
      <span class="bi">${icon('globe')}</span>
      <span class="w"><b>온라인 예약 관리</b><p>예약 링크 · 예약금 · 영업시간</p></span>
      ${icon('chev', 'chev')}
    </button>
  </div>

  <div class="sum3">
    <div><b>${todayBk}</b><span>오늘 예약</span></div>
    <div><b>${DB.customers.length}</b><span>총 고객</span></div>
    <div><b>${activeStaff().length}</b><span>근무 직원</span></div>
  </div>

  <div class="sec-t"><h2>관리</h2></div>
  <div style="padding:0 18px"><div class="list">${adminRows}</div></div>

  <div class="sec-t"><h2>설정 및 연동</h2></div>
  <div style="padding:0 18px"><div class="list">${setupRows}</div></div>

  <div class="sec-t"><h2>플랜</h2></div>
  <div class="plan-card" style="margin-top:0">
    <div class="top"><b>프로 플랜</b><span class="pill blue">무료체험</span></div>
    <div class="bar"><i style="width:${clamp(Math.round((usedDays / totalDays) * 100), 4, 100)}%"></i></div>
    <div class="meta"><span>${dayLabel(DB.plan.trialStart)} 시작</span><em>D-${planD}</em></div>
    <button class="btn line full sm" data-act="open-page" data-p="plan">플랜 관리 및 업그레이드</button>
  </div>
  <div style="height:6px"></div>`;
};

ACT['open-page'] = el => openSub(el.dataset.p);
ACT['ref-copy'] = () => copyText(DB.referrer, '추천인 코드를 복사했어요');
ACT['ref-share'] = async () => {
  const text = `위어스로 살롱 관리 시작해 보세요! 가입할 때 내 추천인 코드 ${DB.referrer} 를 넣으면 1개월 추가 무료예요.`;
  try {
    if (navigator.share) { await navigator.share({ title: '위어스 초대', text }); return; }
  } catch (_) { return; }
  copyText(text, '초대 문구를 복사했어요. 친구에게 보내 보세요');
};
