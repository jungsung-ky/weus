/* ═══════════════════════════════════════════════════════════
   위어스 살롱 매니저 v5 · 상세 화면 (통계 · 마케팅 · 세무 · 경비 · 서비스 · 재고 ·
   직원 · 회원권 · 쿠폰 · 포인트 · 등급 · 프랜차이즈 · 설정 · 서류 · 내보내기 ·
   네이버 · 알림톡 · 전화식별 · 가이드 · 건의 · 리뷰 · 플랜 · 온라인 예약)
   ═══════════════════════════════════════════════════════════ */

/* ── 차트 ──────────────────────────────────────────────── */
function barChart(data, opt = {}) {
  if (!data || !data.length) return '';
  const W = 330, H = 150, top = 22, bot = 24, left = 4, right = 4;
  const max = Math.max(...data.map(d => d.value), 1);
  const n = data.length;
  const gap = n > 14 ? 3 : n > 7 ? 6 : 10;
  const bw = Math.max(5, (W - left - right - gap * (n - 1)) / n);
  const showVal = n <= 8;
  const stepLabel = n <= 8 ? 1 : n <= 14 ? 2 : Math.ceil(n / 7);
  const bars = data.map((d, i) => {
    const h = d.value > 0 ? Math.max(3, Math.round((d.value / max) * (H - top - bot))) : 2;
    const x = left + i * (bw + gap);
    const y = H - bot - h;
    const last = opt.highlightLast && i === n - 1;
    const cls = opt.light && !last ? 'bar-l' : 'bar-r';
    return `<rect class="${cls}" x="${x.toFixed(1)}" y="${y}" width="${bw.toFixed(1)}" height="${h}" rx="4"/>` +
      (showVal && d.value > 0 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${y - 6}" text-anchor="middle">${opt.fmt ? opt.fmt(d.value) : num(d.value)}</text>` : '') +
      (i % stepLabel === 0 ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${e(d.label)}</text>` : '');
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(opt.aria || '추이 차트')}">
    <line x1="${left}" y1="${H - bot}" x2="${W - right}" y2="${H - bot}" stroke="var(--line2)" stroke-width="1"/>${bars}</svg>`;
}

function dailySeries(days, fn) {
  const t = todayStr();
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(t, -i);
    out.push({ date: d, label: dayShort(d), value: fn(d) });
  }
  return out;
}
function monthlySeries(months, fn) {
  const t = todayStr();
  const out = [];
  for (let i = months - 1; i >= 0; i--) {
    const s = addMonths(t, -i).slice(0, 7);
    const d = parseYmd(s + '-01');
    out.push({ mk: s, label: `${d.getMonth() + 1}월`, value: fn(s) });
  }
  return out;
}
const revOn = d => paidPayments().filter(p => isoDay(p.at) === d).reduce((a, p) => a + p.total, 0);
const revInMonth = mk => paidPayments().filter(p => monthKey(isoDay(p.at)) === mk).reduce((a, p) => a + p.total, 0);
const bkOn = d => DB.bookings.filter(b => b.date === d && b.status !== 'canceled').length;
const bkInMonth = mk => DB.bookings.filter(b => monthKey(b.date) === mk && b.status !== 'canceled').length;
const newCustOn = d => DB.customers.filter(c => ymd(new Date(c.createdAt)) === d).length;
const newCustInMonth = mk => DB.customers.filter(c => ymd(new Date(c.createdAt)).slice(0, 7) === mk).length;

/* ═══════════════════════════════════════════════════════════
   1. 통계 분석
   ═══════════════════════════════════════════════════════════ */
PAGES.stats = {
  title: () => '통계 분석',
  render() {
    const r = S.statsRange;
    const books = r === '6m' ? monthlySeries(6, bkInMonth) : dailySeries(r === '30d' ? 30 : 7, bkOn);
    const revs = r === '6m' ? monthlySeries(6, revInMonth) : dailySeries(r === '30d' ? 30 : 7, revOn);
    const news = r === '6m' ? monthlySeries(6, newCustInMonth) : dailySeries(r === '30d' ? 30 : 7, newCustOn);
    const revTotal = revs.reduce((a, x) => a + x.value, 0);
    const bkTotal = books.reduce((a, x) => a + x.value, 0);
    const newTotal = news.reduce((a, x) => a + x.value, 0);
    const periodN = r === '6m' ? 6 : r === '30d' ? 30 : 7;
    const unit = r === '6m' ? '월' : '일';
    const hasAny = DB.payments.length || DB.bookings.length || DB.customers.length;
    if (!hasAny) {
      return `<div class="page"><div class="card empty">${chari(58)}<h3>아직 통계로 보여 드릴 데이터가 없어요</h3><p>고객과 예약, 결제를 기록하면<br>매출·예약·고객 추이가 여기에 그려져요.</p>
        <div class="row-btn"><button class="btn main" data-act="sample-yes-direct">샘플 데이터로 둘러보기</button></div></div></div>`;
    }
    const hs = homeStats();
    return `
    <div class="page">
      <div class="seg">
        <button class="${r === '7d' ? 'on' : ''}" data-act="stats-range" data-r="7d">최근 7일</button>
        <button class="${r === '30d' ? 'on' : ''}" data-act="stats-range" data-r="30d">최근 30일</button>
        <button class="${r === '6m' ? 'on' : ''}" data-act="stats-range" data-r="6m">월별 6개월</button>
      </div>
      <div class="grid2" style="margin-top:12px">
        <div class="metric"><small>기간 매출</small><b>${wonShort(revTotal)}</b><p>${unit} 평균 ${wonShort(Math.round(revTotal / periodN))}</p></div>
        <div class="metric"><small>예약</small><b>${bkTotal}건</b><p>${unit} 평균 ${(bkTotal / periodN).toFixed(1)}건</p></div>
        <div class="metric"><small>신규 고객</small><b>${newTotal}명</b><p>누계 ${DB.customers.length}명</p></div>
        ${(() => { const pc = paidPayments().filter(p => r === '6m' ? monthKey(isoDay(p.at)) >= revs[0].mk : isoDay(p.at) >= revs[0].date).length; return `<div class="metric"><small>평균 객단가</small><b>${wonShort(pc ? Math.round(revTotal / pc) : 0)}</b><p>결제 ${pc}건 · 재방문율 ${hs.revisit}%</p></div>`; })()}
      </div>
      <div class="card" style="margin-top:12px">
        <div style="display:flex;justify-content:space-between;align-items:center"><b class="tiny muted">매출 추이</b><span class="tiny" style="color:var(--main);font-weight:700">${wonShort(revTotal)}</span></div>
        ${barChart(revs.map(x => ({ label: x.label, value: x.value })), { fmt: v => wonShort2(v), aria: '매출 추이', light: r !== '6m' ? false : true, highlightLast: r === '6m' })}
      </div>
      <div class="card" style="margin-top:10px">
        <div style="display:flex;justify-content:space-between;align-items:center"><b class="tiny muted">예약 추이</b><span class="tiny" style="color:var(--main);font-weight:700">${bkTotal}건</span></div>
        ${barChart(books.map(x => ({ label: x.label, value: x.value })), { aria: '예약 추이', light: true, highlightLast: true })}
      </div>
      <div class="card" style="margin-top:10px">
        <div style="display:flex;justify-content:space-between;align-items:center"><b class="tiny muted">신규 고객 추이</b><span class="tiny" style="color:var(--main);font-weight:700">${newTotal}명</span></div>
        ${barChart(news.map(x => ({ label: x.label, value: x.value })), { aria: '신규 고객 추이', light: true, highlightLast: true })}
      </div>
    </div>`;
  },
};
ACT['stats-range'] = el => { S.statsRange = el.dataset.r; draw(); };
ACT['sample-yes-direct'] = () => { loadSample(); applyPrefs(); toast('샘플 데이터를 불러왔어요'); draw(); };

/* ═══════════════════════════════════════════════════════════
   2. 마케팅 분석 (무료)
   ═══════════════════════════════════════════════════════════ */
function rfmOf(c) {
  const a = custAgg(c.id);
  const t = todayStr();
  if (a.visits === 0) return { seg: '신규 고객', desc: '아직 결제 전', c, a };
  const days = monthsBetweenDays(a.lastVisit, t);
  const R = days <= 14 ? 3 : days <= 45 ? 2 : 1;
  const F = a.visits >= 5 ? 3 : a.visits >= 2 ? 2 : 1;
  const M = a.total >= 300000 ? 3 : a.total >= 100000 ? 2 : 1;
  let seg, desc;
  if (R === 3 && F >= 2 && M >= 2) { seg = '충성 고객'; desc = '자주 오고 결제도 큰 고객'; }
  else if (R === 3 && F === 1) { seg = '최근 방문'; desc = '첫 방문 뒤 아직 어린 관계'; }
  else if (R === 3) { seg = '성장 고객'; desc = '최근 방문 · 다시 올 가능성'; }
  else if (R === 2 && F >= 2) { seg = '관심 유지'; desc = '한 달 안 방문 · 팔로업 추천'; }
  else if (R === 1 && F >= 2) { seg = '이탈 위험'; desc = '45일 넘게 뜸한 단골'; }
  else if (R === 1) { seg = '잠자는 고객'; desc = '오랜만에 소식이 끊긴 고객'; }
  else { seg = '일반 고객'; desc = ''; }
  return { seg, desc, c, a, R, F, M };
}
const RFM_ORDER = ['충성 고객', '성장 고객', '최근 방문', '관심 유지', '이탈 위험', '잠자는 고객', '일반 고객', '신규 고객'];
const RFM_COLOR = { '충성 고객': 'green', '성장 고객': 'blue', '최근 방문': 'blue', '관심 유지': 'violet', '이탈 위험': 'amber', '잠자는 고객': 'red', '일반 고객': '', '신규 고객': '' };

PAGES.marketing = {
  title: () => '마케팅 분석',
  render() {
    if (!DB.customers.length) {
      return `<div class="page"><div class="card empty">${chari(58)}<h3>고객이 쌓이면 분석이 시작돼요</h3><p>고객을 등록하고 결제를 기록하면<br>RFM 세그먼트·유입채널·쿠폰·리텐션을 보여 드릴게요.</p>
        <div class="row-btn"><button class="btn main" data-act="sample-yes-direct">샘플 데이터로 둘러보기</button></div></div></div>`;
    }
    const rows = DB.customers.map(rfmOf);
    const groups = {};
    rows.forEach(x => { (groups[x.seg] = groups[x.seg] || []).push(x); });
    const segs = RFM_ORDER.filter(s => groups[s]);
    const maxG = Math.max(...segs.map(s => groups[s].length), 1);
    const channels = {};
    DB.customers.forEach(c => { const ch = c.channel || '기타'; channels[ch] = (channels[ch] || 0) + 1; });
    const chArr = Object.entries(channels).sort((a, b) => b[1] - a[1]);
    const maxCh = Math.max(...chArr.map(x => x[1]), 1);
    const issuedAll = DB.issued.length, usedAll = DB.issued.filter(x => x.used).length;
    const hs = homeStats();
    const t = todayStr();
    const monthAgo = addDays(t, -30);
    const recentVisitors = new Set(paidPayments().filter(p => isoDay(p.at) >= monthAgo).map(p => p.customerId));
    const revisit30 = DB.customers.filter(c => { const ps = paymentsOf(c.id); return ps.length >= 2 && isoDay(ps[0].at) >= monthAgo; }).length;

    return `
    <div class="page">
      <div class="grid2">
        <div class="metric"><small>이번 달 재방문율</small><b>${hs.revisit}%</b><p>전월 ${hs.revisitPrev}%</p></div>
        <div class="metric"><small>30일 내 재방문 고객</small><b>${revisit30}명</b><p>최근 30일 방문 ${recentVisitors.size}명</p></div>
        <div class="metric"><small>쿠폰 사용률</small><b>${issuedAll ? Math.round((usedAll / issuedAll) * 100) : 0}%</b><p>발급 ${issuedAll}장 · 사용 ${usedAll}장</p></div>
        <div class="metric"><small>이탈 위험 고객</small><b>${(groups['이탈 위험'] || []).length + (groups['잠자는 고객'] || []).length}명</b><p>45일 이상 미방문</p></div>
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>RFM 세그먼트</h2><span class="tiny muted">최근성·빈도·금액</span></div>
      <div class="card">
        ${segs.map(s => `<div style="padding:6px 0">
          <div class="hbar" style="padding:2px 0">
            <span class="lb" style="color:var(--ink);font-weight:700">${s}</span>
            <span class="tr"><i style="width:${Math.round((groups[s].length / maxG) * 100)}%"></i></span>
            <span class="vl">${groups[s].length}명</span>
          </div>
          <p class="tiny muted" style="padding-left:2px">${groups[s][0].desc} · ${groups[s].slice(0, 3).map(x => e(x.c.name)).join(', ')}${groups[s].length > 3 ? ' 외' : ''}</p>
        </div>`).join('')}
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>유입 채널</h2></div>
      <div class="card">
        ${chArr.map(([ch, n]) => `<div class="hbar">
          <span class="lb">${e(ch)}</span>
          <span class="tr"><i style="width:${Math.round((n / maxCh) * 100)}%"></i></span>
          <span class="vl">${n}명</span>
        </div>`).join('')}
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>쿠폰 성과</h2><button data-act="open-page" data-p="coupons">쿠폰 관리 ${icon('chev', 'chev')}</button></div>
      <div class="list">
        ${DB.coupons.length ? DB.coupons.map(cp => {
          const iss = DB.issued.filter(x => x.couponId === cp.id);
          const used = iss.filter(x => x.used).length;
          return `<div class="row">
            <span class="ri amber">${icon('coupon')}</span>
            <span class="w"><b>${e(cp.name)}</b><p>발급 ${iss.length}장 · 사용 ${used}장</p></span>
            <span class="pill ${cp.active ? 'green' : 'line'}">${cp.active ? '사용 중' : '꺼짐'}</span>
          </div>`;
        }).join('') : `<div class="row"><span class="w"><p>등록된 쿠폰이 없어요</p></span></div>`}
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>리텐션 인사이트</h2></div>
      <div class="card">
        <div class="kv"><span>45일 이상 미방문 단골</span><b>${(groups['이탈 위험'] || []).length}명</b></div>
        <div class="kv"><span>한 번 방문하고 안 온 고객</span><b>${rows.filter(x => x.a.visits === 1 && monthsBetweenDays(x.a.lastVisit, t) > 30).length}명</b></div>
        <div class="kv"><span>재구매까지 걸린 평균 일수</span><b>${avgReturnDays()}일</b></div>
        <p class="hint">이탈 위험 고객에게는 쿠폰을 발급해 다시 찾아올 계기를 만들어 보세요.</p>
      </div>
    </div>`;
  },
};
function avgReturnDays() {
  let sum = 0, n = 0;
  DB.customers.forEach(c => {
    const ps = paymentsOf(c.id).slice().reverse();
    for (let i = 1; i < ps.length; i++) { sum += monthsBetweenDays(isoDay(ps[i - 1].at), isoDay(ps[i].at)); n++; }
  });
  return n ? Math.round(sum / n) : 0;
}

/* ═══════════════════════════════════════════════════════════
   3. 예측 분석 (v6: 잠금 없이 기록으로 계산)
   ═══════════════════════════════════════════════════════════ */
PAGES.ai = {
  title: () => '예측 분석',
  render() {
    const t = todayStr();
    const ps = paidPayments();
    const mRev = k => ps.filter(p => monthKey(isoDay(p.at)) === k).reduce((a, p) => a + p.total, 0);
    const months = [addMonths(t, -1), addMonths(t, -2), addMonths(t, -3)].map(x => monthKey(x));
    const revs = months.map(mRev);
    const nz = revs.filter(x => x > 0);
    const avg = nz.length ? Math.round(nz.reduce((a, b) => a + b, 0) / nz.length) : 0;
    const thisM = mRev(monthKey(t));
    const due = dueContacts(8);
    const wd = [0, 0, 0, 0, 0, 0, 0];
    const hrs = { '오전 (12시 전)': 0, '오후 (12~5시)': 0, '저녁 (5시 후)': 0 };
    ps.forEach(p => {
      const d = new Date(p.at); wd[d.getDay()]++;
      const h = d.getHours(); if (h < 12) hrs['오전 (12시 전)']++; else if (h < 17) hrs['오후 (12~5시)']++; else hrs['저녁 (5시 후)']++;
    });
    const wdName = ['일', '월', '화', '수', '목', '금', '토'];
    const wdTop = wd.indexOf(Math.max(...wd));
    const hrTop = Object.keys(hrs).sort((a, b) => hrs[b] - hrs[a])[0];
    const totalBk = DB.bookings.filter(b => b.status !== 'canceled').length;
    return `<div class="page">
      <p class="hint" style="margin:0 2px 8px">지금까지 쌓인 결제·예약 기록으로 계산한 예측이에요. 무료 기능이며, 기록이 쌓일수록 더 맞아요.</p>
      <div class="card">
        <small class="tiny muted">다음 달 예상 매출</small>
        <div class="big-num" style="margin-top:4px">${avg ? wonShort(avg) : '—'}</div>
        <p class="hint">최근 3개월 매출 평균 기준 · 이번 달은 지금까지 ${wonShort(thisM)}</p>
      </div>
      <div class="card">
        <div style="display:flex;align-items:baseline;justify-content:space-between"><b>연락할 손님</b><span class="pill ${due.length ? 'blue' : ''}">${due.length}명</span></div>
        <p class="hint">시술 주기가 지나 연락할 때가 된 손님이에요.</p>
        ${due.length ? `<div class="list" style="box-shadow:none;margin-top:10px;background:var(--soft)">${due.map(({ c, n }) => `<button class="row" data-act="due-contact" data-id="${c.id}">
          <span class="w"><b>${e(c.name)}</b><p>마지막 방문 ${agoPhrase(n.last)} · ${e(tagsOfCustomer(c).join(' · ') || '방문')}</p></span>
          <span class="pill amber">연락</span>
        </button>`).join('')}</div>` : `<p class="hint">지금은 연락할 손님이 없어요.</p>`}
      </div>
      <div class="card">
        <b>손님이 많은 요일·시간</b>
        <p class="hint">결제 ${ps.length}건 기준 · 예약 ${totalBk}건</p>
        <div style="margin-top:8px">
          ${['일', '월', '화', '수', '목', '금', '토'].map((n, i) => `<div class="hbar"><span class="lb">${n}요일</span><span class="tr"><i style="width:${Math.round((wd[i] / (Math.max(...wd) || 1)) * 100)}%"></i></span><span class="vl">${wd[i]}건</span></div>`).join('')}
        </div>
        <p class="hint">가장 많은 요일은 <b>${wd[wdTop] ? wdName[wdTop] + '요일' : '—'}</b>, 많은 시간대는 <b>${hoursTopLabel(hrs)}</b>예요.</p>
      </div>
      <p class="hint" style="text-align:center;margin-top:10px">매출·고객 통계는 [더보기 → 통계 분석]에서 자세히 볼 수 있어요.</p>
    </div>`;
  },
};
function hoursTopLabel(hrs) { const k = Object.keys(hrs).sort((a, b) => hrs[b] - hrs[a])[0]; return hrs[k] ? k : '—'; }

/* ═══════════════════════════════════════════════════════════
   4. 세무 관리
   ═══════════════════════════════════════════════════════════ */
function quarterOf(d) {
  const dt = parseYmd(d);
  const q = Math.floor(dt.getMonth() / 3) + 1;
  const startM = (q - 1) * 3 + 1;
  const start = `${dt.getFullYear()}-${p2(startM)}-01`;
  const end = ymd(new Date(dt.getFullYear(), startM + 2, 0));
  const dueY = q === 4 ? dt.getFullYear() + 1 : dt.getFullYear();
  const dueM = q === 4 ? 1 : startM + 3;
  return { q, start, end, due: `${dueY}-${p2(dueM)}-25`, label: `${dt.getFullYear()}년 ${q}분기 (${startM}~${startM + 2}월)` };
}
function incomeTax(income) {
  if (income <= 0) return 0;
  const b = [[14000000, 0.06, 0], [50000000, 0.15, 1260000], [88000000, 0.24, 5760000], [150000000, 0.35, 15440000], [Infinity, 0.38, 19940000]];
  for (const [lim, rate, cut] of b) if (income <= lim) return Math.max(0, Math.floor(income * rate - cut));
  return 0;
}
PAGES.tax = {
  title: () => '세무 관리',
  render() {
    const t = todayStr();
    const q = quarterOf(t);
    const qPays = paidPayments().filter(p => isoDay(p.at) >= q.start && isoDay(p.at) <= q.end);
    const qTotal = qPays.reduce((a, p) => a + p.total, 0);
    const supply = Math.round(qTotal / 1.1);
    const vat = qTotal - supply;
    const year = t.slice(0, 4);
    const yearRev = paidPayments().filter(p => isoDay(p.at).slice(0, 4) === year).reduce((a, p) => a + p.total, 0);
    const yearExp = DB.expenses.filter(x => x.date.slice(0, 4) === year).reduce((a, x) => a + x.amount, 0);
    const income = Math.max(0, Math.round(yearRev / 1.1) - yearExp - 1500000);
    const tax = incomeTax(income);
    const months = [0, 1, 2].map(i => addMonths(t, -i).slice(0, 7)).map(mk => ({ mk, rev: revInMonth(mk) }));

    // 인사이트: 최근 30일 시술별 매출 1위
    const svcRev = {};
    paidPayments().filter(p => isoDay(p.at) >= addDays(t, -30)).forEach(p => (p.items || []).forEach(i => { if (i.type === 'service') svcRev[i.name] = (svcRev[i.name] || 0) + i.price * i.qty; }));
    const topSvc = Object.entries(svcRev).sort((a, b) => b[1] - a[1])[0];
    const expRatio = yearRev ? Math.round((yearExp / yearRev) * 100) : 0;

    return `
    <div class="page">
      <div class="card" style="background:var(--main-bg);box-shadow:none">
        <div class="tiny" style="font-weight:700;color:var(--main-dark)">${q.label} · 예상 부가세</div>
        <div class="big-num" style="margin-top:6px">${won(vat)}</div>
        <p class="tiny muted" style="margin-top:4px">과세 매출 ${won(qTotal)} 중 공급가액 ${won(supply)} · 부가세 ${won(vat)}</p>
        <div class="kv" style="margin-top:8px"><span>신고·납부 기한</span><b>${dayLabelLong(q.due)}</b></div>
        <p class="hint">매출을 부가세 포함 가격으로 보고 계산했어요. 참고용 간이 계산이니 실제 신고는 세무사와 확인해 주세요.</p>
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>월별 매출·부가세</h2></div>
      <div class="list">
        ${months.map(m => { const s = Math.round(m.rev / 1.1); return `<div class="row">
          <span class="ri soft">${icon('receipt')}</span>
          <span class="w"><b>${Number(m.mk.slice(5, 7))}월 매출</b><p>공급가액 ${won(s)} · 부가세 ${won(m.rev - s)}</p></span>
          <span class="r">${wonShort(m.rev)}</span>
        </div>`; }).join('')}
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>종합소득세 간이 추정</h2><span class="tiny muted">${year}년</span></div>
      <div class="card">
        <div class="kv"><span>${year}년 매출 (부가세 포함)</span><b>${won(yearRev)}</b></div>
        <div class="kv"><span>경비 합계</span><b>-${won(yearExp)}</b></div>
        <div class="kv"><span>기본 공제 (추정)</span><b>-1,500,000원</b></div>
        <div class="kv"><span>과세표준 (추정)</span><b>${won(income)}</b></div>
        <div class="kv"><span>예상 종합소득세</span><b>${won(tax)}</b></div>
        <p class="hint">올해 신고된 매출·경비를 바탕으로 한 간이 추정이에요. 다음 해 5월 신고 전에 세무사와 확인해 주세요.</p>
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>인사이트</h2></div>
      <div class="card">
        <div class="kv"><span>최근 30일 매출 1위 시술</span><b>${topSvc ? e(topSvc[0]) + ' · ' + wonShort(topSvc[1]) : '—'}</b></div>
        <div class="kv"><span>매출 대비 경비 비율</span><b>${expRatio}%</b></div>
        <div class="kv"><span>이번 분기 결제 건수</span><b>${qPays.length}건</b></div>
        <p class="hint">${expRatio > 40 ? '경비 비율이 조금 높아요. 경비 관리에서 항목별 지출을 확인해 보세요.' : '경비 비율이 안정적이에요. 이 흐름을 유지해 보세요.'}</p>
      </div>
    </div>`;
  },
};

/* ═══════════════════════════════════════════════════════════
   5. 경비 관리
   ═══════════════════════════════════════════════════════════ */
const EXP_CATS = ['임대료', '인건비', '재료비', '홍보비', '기타'];
PAGES.expenses = {
  title: () => '경비 관리',
  right: () => `<button class="ib r" data-act="exp-new" aria-label="지출 추가">${icon('plus')}</button>`,
  render() {
    const mk = S.expMonth;
    const list = DB.expenses.filter(x => x.date.slice(0, 7) === mk).sort((a, b) => (a.date < b.date ? 1 : -1));
    const total = list.reduce((a, x) => a + x.amount, 0);
    const byCat = {};
    list.forEach(x => { byCat[x.cat] = (byCat[x.cat] || 0) + x.amount; });
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const maxC = Math.max(...cats.map(c => c[1]), 1);
    const d = parseYmd(mk + '-01');
    return `
    <div class="page">
      <div class="date-nav" style="padding:0 0 10px">
        <button class="ib" data-act="exp-month" data-n="-1" aria-label="이전 달">${icon('back')}</button>
        <div class="dn">${d.getFullYear()}년 ${d.getMonth() + 1}월</div>
        <button class="ib" data-act="exp-month" data-n="1" aria-label="다음 달">${icon('chev')}</button>
      </div>
      <div class="card">
        <div class="tiny muted" style="font-weight:700">이 달 총 지출</div>
        <div class="big-num" style="margin-top:4px">${won(total)}</div>
        <p class="tiny muted" style="margin-top:2px">${list.length}건 · 매출 대비 ${revInMonth(mk) ? Math.round((total / revInMonth(mk)) * 100) : 0}%</p>
        ${cats.length ? `<div style="margin-top:12px">${cats.map(([c, v]) => `<div class="hbar">
          <span class="lb">${e(c)}</span><span class="tr"><i style="width:${Math.round((v / maxC) * 100)}%"></i></span><span class="vl">${wonShort2(v)}</span>
        </div>`).join('')}</div>` : ''}
      </div>
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>지출 내역</h2><button data-act="exp-new">${icon('plus')}지출 추가</button></div>
      ${list.length ? `<div class="list">${list.map(x => `<button class="row" data-act="exp-open" data-id="${x.id}">
        <span class="ri soft">${icon('wallet')}</span>
        <span class="w"><b>${e(x.title)}</b><p>${x.date} · ${e(x.cat)}</p></span>
        <span class="r">${won(x.amount)}</span>
      </button>`).join('')}</div>` : `<div class="card empty sm"><p>이 달에는 기록한 지출이 없어요.<br>오른쪽 위 + 로 지출을 추가해 보세요.</p></div>`}
    </div>`;
  },
};
ACT['exp-month'] = el => { S.expMonth = addMonths(S.expMonth + '-01', Number(el.dataset.n)).slice(0, 7); draw(); };
ACT['exp-new'] = () => openExpForm();
function openExpForm(id = null) {
  const x = id ? DB.expenses.find(k => k.id === id) : null;
  openSheet(x ? '지출 수정' : '지출 추가', `<form id="shf" novalidate>
    <div class="two">
      <label class="f"><span>날짜</span><input name="date" type="date" value="${x ? x.date : todayStr()}"></label>
      <label class="f"><span>카테고리</span><select name="cat">${EXP_CATS.map(c => `<option ${x && x.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    </div>
    <label class="f"><span>내용</span><input name="title" value="${x ? e(x.title) : ''}" placeholder="예) 12월 임대료"></label>
    <label class="f"><span>금액</span><input name="amount" type="number" inputmode="numeric" value="${x ? x.amount : ''}" placeholder="0"></label>
    <div class="ft">
      ${x ? `<button type="button" class="btn danger" data-act="exp-del" data-id="${x.id}">${icon('trash')}</button>` : `<button type="button" class="btn" data-act="sheet-close">취소</button>`}
      <button type="submit" class="btn main">${x ? '수정 저장' : '저장'}</button>
    </div>
  </form>`, fd => {
    const title = String(fd.get('title') || '').trim();
    const amount = Math.round(Number(fd.get('amount')) || 0);
    if (!title || amount <= 0) { toast('내용과 금액을 넣어 주세요'); return false; }
    const data = { date: fd.get('date') || todayStr(), cat: fd.get('cat') || '기타', title, amount };
    if (x) Object.assign(x, data); else DB.expenses.push(Object.assign({ id: uid('x') }, data));
    save(); toast(x ? '지출을 수정했어요' : '지출을 추가했어요'); draw();
  });
}
ACT['exp-open'] = el => openExpForm(el.dataset.id);
ACT['exp-del'] = el => { DB.expenses = DB.expenses.filter(x => x.id !== el.dataset.id); save(); closeSheet(); toast('지출을 삭제했어요'); draw(); };

/* ═══════════════════════════════════════════════════════════
   6. 서비스 관리
   ═══════════════════════════════════════════════════════════ */
PAGES.services = {
  title: () => '서비스 관리',
  right: () => `<button class="ib r" data-act="svc-new" aria-label="시술 추가">${icon('plus')}</button>`,
  render() {
    const groups = {};
    DB.services.forEach(s => { (groups[s.cat || '기타'] = groups[s.cat || '기타'] || []).push(s); });
    const cats = DB.serviceCats.filter(c => groups[c] || true);
    return `
    <div class="page">
      <div class="card" style="display:flex;align-items:center;gap:10px">
        <span class="ri" style="width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:var(--main-bg);color:var(--main)">${icon('scissors')}</span>
        <div style="flex:1"><b style="font-size:.95rem">시술 메뉴 ${DB.services.length}개</b><p class="tiny muted">예약과 POS에 바로 쓰여요</p></div>
        <button class="btn xs line" data-act="cat-manage">카테고리</button>
      </div>
      ${cats.map(c => {
        const list = groups[c] || [];
        if (!list.length) return '';
        return `<div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>${e(c)}</h2><span class="tiny muted">${list.length}개</span></div>
        <div class="list">${list.map(s => `<button class="row" data-act="svc-edit" data-id="${s.id}">
          <span class="w"><b>${e(s.name)}</b><p>${e(s.cat)} · ${s.min}분</p></span>
          <span class="r"><b style="color:var(--ink)">${won(s.price)}</b></span>
        </button>`).join('')}</div>`;
      }).join('')}
      ${DB.services.length ? '' : `<div class="card empty sm"><p>등록된 시술이 없어요.<br>오른쪽 위 + 로 시술을 추가해 보세요.</p></div>`}
      <button class="btn soft-blue full" style="margin-top:16px" data-act="svc-new">${icon('plus')}시술 추가</button>
    </div>`;
  },
};
ACT['svc-new'] = () => openSvcForm();
ACT['svc-edit'] = el => openSvcForm(el.dataset.id);
function openSvcForm(id = null) {
  const s = id ? svcById(id) : null;
  openSheet(s ? '시술 수정' : '시술 추가', `<form id="shf" novalidate>
    <label class="f"><span>시술 이름</span><input name="name" value="${s ? e(s.name) : ''}" placeholder="예) 레이어드 컷"></label>
    <div class="two">
      <label class="f"><span>카테고리</span><select name="cat">${DB.serviceCats.map(c => `<option ${s && s.cat === c ? 'selected' : ''}>${e(c)}</option>`).join('')}</select></label>
      <label class="f"><span>소요 시간 (분)</span><input name="min" type="number" inputmode="numeric" value="${s ? s.min : 60}"></label>
    </div>
    <label class="f"><span>가격</span><input name="price" type="number" inputmode="numeric" value="${s ? s.price : ''}" placeholder="0"></label>
    <div class="ft">
      ${s ? `<button type="button" class="btn danger" data-act="svc-del" data-id="${s.id}">${icon('trash')}</button>` : `<button type="button" class="btn" data-act="sheet-close">취소</button>`}
      <button type="submit" class="btn main">${s ? '수정 저장' : '저장'}</button>
    </div>
  </form>`, fd => {
    const name = String(fd.get('name') || '').trim();
    const price = Math.round(Number(fd.get('price')) || 0);
    if (!name || price <= 0) { toast('시술 이름과 가격을 넣어 주세요'); return false; }
    const data = { name, cat: fd.get('cat') || '기타', price, min: Math.max(0, Math.round(Number(fd.get('min')) || 0)) };
    if (s) Object.assign(s, data); else DB.services.push(Object.assign({ id: uid('s') }, data));
    save(); toast(s ? '시술을 수정했어요' : '시술을 추가했어요'); draw();
  });
}
ACT['svc-del'] = el => { DB.services = DB.services.filter(x => x.id !== el.dataset.id); save(); closeSheet(); toast('시술을 삭제했어요'); draw(); };
ACT['cat-manage'] = () => {
  openSheet('카테고리 관리', `
    <p class="lead">시술을 묶는 카테고리를 추가하거나 지울 수 있어요.</p>
    <div class="list" style="margin-top:12px">
      ${DB.serviceCats.map(c => `<div class="row"><span class="w"><b>${e(c)}</b><p>${DB.services.filter(s => s.cat === c).length}개 시술</p></span>
        <button class="btn xs danger" data-act="cat-del" data-c="${e(c)}">삭제</button></div>`).join('')}
    </div>
    <form id="shf"><label class="f"><span>새 카테고리</span><input name="cat" placeholder="예) 두피관리"></label>
      <div class="ft"><button type="button" class="btn" data-act="sheet-close">닫기</button><button type="submit" class="btn main">추가</button></div></form>`, fd => {
    const c = String(fd.get('cat') || '').trim();
    if (!c) { toast('카테고리 이름을 넣어 주세요'); return false; }
    if (DB.serviceCats.includes(c)) { toast('이미 있는 카테고리예요'); return false; }
    DB.serviceCats.push(c); save(); toast('카테고리를 추가했어요'); draw();
    return false;
  });
};
ACT['cat-del'] = el => {
  const c = el.dataset.c;
  if (DB.serviceCats.length <= 1) { toast('카테고리는 하나 이상 있어야 해요'); return; }
  if (DB.services.some(s => s.cat === c)) { toast('시술이 있는 카테고리는 지울 수 없어요'); return; }
  DB.serviceCats = DB.serviceCats.filter(x => x !== c); save(); toast('카테고리를 삭제했어요'); draw();
  ACT['cat-manage']();
};

/* ═══════════════════════════════════════════════════════════
   7. 재고 관리
   ═══════════════════════════════════════════════════════════ */
PAGES.inventory = {
  title: () => '재고 관리',
  right: () => `<button class="ib r" data-act="inv-new" aria-label="품목 추가">${icon('plus')}</button>`,
  render() {
    const lows = lowStock();
    const totalVal = DB.inventory.reduce((a, i) => a + i.qty * (i.price || 0), 0);
    return `
    <div class="page">
      <div class="grid2">
        <div class="metric"><small>전체 품목</small><b>${DB.inventory.length}개</b><p>재고 금액 ${wonShort(totalVal)}</p></div>
        <div class="metric"><small>부족 품목</small><b style="color:${lows.length ? 'var(--red)' : 'inherit'}">${lows.length}개</b><p>${lows.length ? '기준 이하로 내려갔어요' : '모두 넉넉해요'}</p></div>
      </div>
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>재고 목록</h2><button data-act="inv-new">${icon('plus')}품목 추가</button></div>
      ${DB.inventory.length ? `<div class="list">${DB.inventory.map(i => {
        const low = i.qty <= i.min;
        return `<div class="row">
          <span class="ri ${low ? 'red' : 'soft'}">${icon('box')}</span>
          <button class="w" style="text-align:left" data-act="inv-edit" data-id="${i.id}">
            <b>${e(i.name)} ${low ? '<span class="pill red">부족</span>' : ''}</b>
            <p>기준 ${i.min}${e(i.unit)} · 단가 ${won(i.price || 0)}</p>
          </button>
          <span style="display:flex;align-items:center;gap:6px;flex:none">
            <button class="ib" style="width:32px;height:32px;background:var(--soft);border-radius:10px" data-act="inv-adj" data-id="${i.id}" data-n="-1" aria-label="줄이기">${icon('minus')}</button>
            <b class="num" style="min-width:34px;text-align:center;font-size:.92rem">${i.qty}${e(i.unit)}</b>
            <button class="ib" style="width:32px;height:32px;background:var(--soft);border-radius:10px" data-act="inv-adj" data-id="${i.id}" data-n="1" aria-label="늘리기">${icon('plus')}</button>
          </span>
        </div>`;
      }).join('')}</div>` : `<div class="card empty sm"><p>등록된 재고 품목이 없어요.<br>오른쪽 위 + 로 품목을 추가해 보세요.</p></div>`}
    </div>`;
  },
};
ACT['inv-adj'] = el => {
  const it = DB.inventory.find(x => x.id === el.dataset.id); if (!it) return;
  it.qty = Math.max(0, it.qty + Number(el.dataset.n)); save(); draw();
};
ACT['inv-new'] = () => openInvForm();
ACT['inv-edit'] = el => openInvForm(el.dataset.id);
function openInvForm(id = null) {
  const i = id ? DB.inventory.find(x => x.id === id) : null;
  openSheet(i ? '품목 수정' : '품목 추가', `<form id="shf" novalidate>
    <label class="f"><span>품목 이름</span><input name="name" value="${i ? e(i.name) : ''}" placeholder="예) 펌약 (1제)"></label>
    <div class="two">
      <label class="f"><span>현재 수량</span><input name="qty" type="number" inputmode="numeric" value="${i ? i.qty : 0}"></label>
      <label class="f"><span>단위</span><input name="unit" value="${i ? e(i.unit) : '개'}" placeholder="개"></label>
    </div>
    <div class="two">
      <label class="f"><span>부족 기준</span><input name="min" type="number" inputmode="numeric" value="${i ? i.min : 3}"></label>
      <label class="f"><span>단가</span><input name="price" type="number" inputmode="numeric" value="${i ? i.price : ''}" placeholder="0"></label>
    </div>
    <div class="ft">
      ${i ? `<button type="button" class="btn danger" data-act="inv-del" data-id="${i.id}">${icon('trash')}</button>` : `<button type="button" class="btn" data-act="sheet-close">취소</button>`}
      <button type="submit" class="btn main">${i ? '수정 저장' : '저장'}</button>
    </div>
  </form>`, fd => {
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('품목 이름을 넣어 주세요'); return false; }
    const data = { name, qty: Math.max(0, Math.round(Number(fd.get('qty')) || 0)), unit: String(fd.get('unit') || '개').trim() || '개', min: Math.max(0, Math.round(Number(fd.get('min')) || 0)), price: Math.max(0, Math.round(Number(fd.get('price')) || 0)) };
    if (i) Object.assign(i, data); else DB.inventory.push(Object.assign({ id: uid('n') }, data));
    save(); toast(i ? '품목을 수정했어요' : '품목을 추가했어요'); draw();
  });
}
ACT['inv-del'] = el => { DB.inventory = DB.inventory.filter(x => x.id !== el.dataset.id); save(); closeSheet(); toast('품목을 삭제했어요'); draw(); };

/* ═══════════════════════════════════════════════════════════
   8. 직원 관리
   ═══════════════════════════════════════════════════════════ */
PAGES.staff = {
  title: () => '직원 관리',
  right: () => `<button class="ib r" data-act="staff-new" aria-label="직원 추가">${icon('plus')}</button>`,
  render() {
    return `
    <div class="page">
      <div class="grid2">
        <div class="metric"><small>근무 직원</small><b>${activeStaff().length}명</b><p>전체 ${DB.staff.length}명</p></div>
        <div class="metric"><small>오늘 예약 담당</small><b>${new Set(DB.bookings.filter(b => b.date === todayStr() && b.status !== 'canceled' && b.staffId).map(b => b.staffId)).size}명</b><p>예약에 배정된 직원</p></div>
      </div>
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>직원 목록</h2><button data-act="staff-new">${icon('plus')}직원 추가</button></div>
      <div class="list">
        ${DB.staff.map(s => `<div class="row">
          <button class="w" style="text-align:left;display:flex;align-items:center;gap:12px;min-width:0" data-act="staff-edit" data-id="${s.id}">
            ${avatar(s.name)}
            <span style="flex:1;min-width:0"><b>${e(s.name)} ${s.active === false ? '<span class="pill">휴직</span>' : ''}</b><p>${e(s.role || '직원')}${s.phone ? ' · ' + phoneFmt(s.phone) : ''}</p></span>
          </button>
          <button class="switch" role="switch" aria-checked="${s.active !== false}" aria-label="${e(s.name)} 근무 여부" data-act="staff-on" data-id="${s.id}"></button>
        </div>`).join('')}
      </div>
      <p class="hint" style="margin-top:10px">오른쪽 스위치를 끄면 예약 담당 목록에서 빠져요. 이름을 누르면 정보를 고칠 수 있어요.</p>
    </div>`;
  },
};
ACT['staff-new'] = () => openStaffForm();
ACT['staff-edit'] = el => openStaffForm(el.dataset.id);
ACT['staff-on'] = el => { const s = staffById(el.dataset.id); if (!s) return; s.active = !(s.active !== false); save(); draw(); toast(s.active ? '근무중으로 바꿨어요' : '휴직으로 표시했어요'); };
function openStaffForm(id = null) {
  const s = id ? staffById(id) : null;
  openSheet(s ? '직원 수정' : '직원 추가', `<form id="shf" novalidate>
    <div class="two">
      <label class="f"><span>이름</span><input name="name" value="${s ? e(s.name) : ''}" placeholder="예) 김하늘"></label>
      <label class="f"><span>직책</span><input name="role" value="${s ? e(s.role || '') : ''}" placeholder="예) 디자이너"></label>
    </div>
    <label class="f"><span>전화번호</span><input name="phone" type="tel" value="${s ? e(s.phone || '') : ''}" placeholder="010-0000-0000"></label>
    <div class="ft">
      ${s && DB.staff.length > 1 ? `<button type="button" class="btn danger" data-act="staff-del" data-id="${s.id}">${icon('trash')}</button>` : `<button type="button" class="btn" data-act="sheet-close">취소</button>`}
      <button type="submit" class="btn main">${s ? '수정 저장' : '저장'}</button>
    </div>
  </form>`, fd => {
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('이름을 넣어 주세요'); return false; }
    const data = { name, role: String(fd.get('role') || '').trim() || '직원', phone: String(fd.get('phone') || '').trim() };
    if (s) Object.assign(s, data); else DB.staff.push(Object.assign({ id: uid('st'), active: true }, data));
    save(); toast(s ? '직원 정보를 수정했어요' : '직원을 추가했어요'); draw();
  });
}
ACT['staff-del'] = el => {
  if (DB.staff.length <= 1) { toast('직원은 한 명 이상 있어야 해요'); return; }
  DB.staff = DB.staff.filter(x => x.id !== el.dataset.id); save(); closeSheet(); toast('직원을 삭제했어요'); draw();
};

/* ═══════════════════════════════════════════════════════════
   9. 회원권 관리
   ═══════════════════════════════════════════════════════════ */
PAGES.passes = {
  title: () => '회원권 관리',
  right: () => `<button class="ib r" data-act="pass-new" aria-label="회원권 추가">${icon('plus')}</button>`,
  render() {
    const cps = DB.customerPasses.slice().sort((a, b) => (a.expires < b.expires ? -1 : 1));
    const active = cps.filter(x => x.remaining > 0);
    return `
    <div class="page">
      <div class="grid2">
        <div class="metric"><small>판매 중 회원권 상품</small><b>${DB.passes.length}개</b><p>POS에서 바로 판매</p></div>
        <div class="metric"><small>잔여 회원권</small><b>${active.length}개</b><p>남은 이용 ${active.reduce((a, x) => a + x.remaining, 0)}회</p></div>
      </div>
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>회원권 상품</h2><button data-act="pass-new">${icon('plus')}상품 추가</button></div>
      ${DB.passes.length ? `<div class="list">${DB.passes.map(p => `<button class="row" data-act="pass-edit" data-id="${p.id}">
        <span class="ri amber">${icon('ticket')}</span>
        <span class="w"><b>${e(p.name)}</b><p>${p.sessions}회 · 유효 ${p.validDays || 90}일</p></span>
        <span class="r"><b style="color:var(--ink)">${won(p.price)}</b></span>
      </button>`).join('')}</div>` : `<div class="card empty sm"><p>등록된 회원권 상품이 없어요.</p></div>`}
      <button class="btn soft-blue full" style="margin-top:12px" data-act="pass-sell">${icon('card')}회원권 판매하기</button>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>고객별 잔여 회원권</h2><span class="tiny muted">${cps.length}개</span></div>
      ${cps.length ? `<div class="list">${cps.map(x => { const c = custById(x.customerId); return `<div class="row">
        ${avatar(c ? c.name : '?', 'sm')}
        <span class="w"><b>${e(c ? c.name : '삭제된 고객')} · ${e(x.name)}</b><p>${x.expires}까지 · 판매 ${x.soldAt}</p></span>
        <span class="pill ${x.remaining > 0 ? 'green' : 'line'}">${x.remaining}/${x.total}회</span>
      </div>`; }).join('')}</div>` : `<div class="card empty sm"><p>아직 판매된 회원권이 없어요.</p></div>`}
    </div>`;
  },
};
ACT['pass-new'] = () => openPassForm();
ACT['pass-edit'] = el => openPassForm(el.dataset.id);
function openPassForm(id = null) {
  const p = id ? passById(id) : null;
  openSheet(p ? '회원권 수정' : '회원권 추가', `<form id="shf" novalidate>
    <label class="f"><span>회원권 이름</span><input name="name" value="${p ? e(p.name) : ''}" placeholder="예) 클리닉 5회권"></label>
    <div class="two">
      <label class="f"><span>이용 횟수</span><input name="sessions" type="number" inputmode="numeric" value="${p ? p.sessions : 5}"></label>
      <label class="f"><span>유효 기간 (일)</span><input name="validDays" type="number" inputmode="numeric" value="${p ? p.validDays || 90 : 90}"></label>
    </div>
    <label class="f"><span>판매 가격</span><input name="price" type="number" inputmode="numeric" value="${p ? p.price : ''}" placeholder="0"></label>
    <div class="ft">
      ${p ? `<button type="button" class="btn danger" data-act="pass-del" data-id="${p.id}">${icon('trash')}</button>` : `<button type="button" class="btn" data-act="sheet-close">취소</button>`}
      <button type="submit" class="btn main">${p ? '수정 저장' : '저장'}</button>
    </div>
  </form>`, fd => {
    const name = String(fd.get('name') || '').trim();
    const price = Math.round(Number(fd.get('price')) || 0);
    if (!name || price <= 0) { toast('이름과 가격을 넣어 주세요'); return false; }
    const data = { name, sessions: Math.max(1, Math.round(Number(fd.get('sessions')) || 1)), validDays: Math.max(1, Math.round(Number(fd.get('validDays')) || 90)), price };
    if (p) Object.assign(p, data); else DB.passes.push(Object.assign({ id: uid('ps') }, data));
    save(); toast(p ? '회원권을 수정했어요' : '회원권을 추가했어요'); draw();
  });
}
ACT['pass-del'] = el => { DB.passes = DB.passes.filter(x => x.id !== el.dataset.id); save(); closeSheet(); toast('회원권을 삭제했어요'); draw(); };
ACT['pass-sell'] = () => {
  if (!DB.passes.length) { toast('회원권 상품을 먼저 등록해 주세요'); return; }
  if (!DB.customers.length) { toast('고객을 먼저 등록해 주세요'); return; }
  openSheet('회원권 판매', `<form id="shf" novalidate>
    <label class="f"><span>고객</span><select name="customerId">${DB.customers.map(c => `<option value="${c.id}">${e(c.name)} · ${phoneFmt(c.phone)}</option>`).join('')}</select></label>
    <label class="f"><span>회원권</span><select name="passId">${DB.passes.map(p => `<option value="${p.id}">${e(p.name)} · ${won(p.price)} · ${p.sessions}회</option>`).join('')}</select></label>
    <label class="f"><span>결제 수단</span><select name="method">${Object.entries(PAY_M).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
    <div class="ft"><button type="button" class="btn" data-act="sheet-close">취소</button><button type="submit" class="btn main">판매하고 매출 기록</button></div>
  </form>`, fd => {
    const c = custById(fd.get('customerId')); const p = passById(fd.get('passId'));
    if (!c || !p) { toast('고객과 회원권을 골라 주세요'); return false; }
    const today = todayStr();
    const earned = p.price >= (DB.points.minAmount || 0) && !(DB.points.exclude || []).includes(fd.get('method')) ? Math.floor(p.price * DB.points.rate / 100) : 0;
    const pay = { id: uid('p'), at: nowISO(), date: today, customerId: c.id, customerName: c.name, items: [{ type: 'pass', name: p.name, price: p.price, qty: 1, refId: p.id }], gross: p.price, discount: 0, pointsUsed: 0, couponIssueId: null, total: p.price, method: fd.get('method') || 'card', pointsEarned: earned, bookingId: null, passUse: [] };
    DB.payments.unshift(pay);
    c.points = (c.points || 0) + earned;
    DB.customerPasses.push({ id: uid('cps'), customerId: c.id, passId: p.id, name: p.name, total: p.sessions, remaining: p.sessions, soldAt: today, expires: addDays(today, p.validDays || 90) });
    DB.checklist.sale = true;
    save(); toast(`${c.name}님께 ${p.name} 판매 완료`); haptic('confirm'); draw();
  });
};

/* ═══════════════════════════════════════════════════════════
   10. 쿠폰 관리
   ═══════════════════════════════════════════════════════════ */
PAGES.coupons = {
  title: () => '쿠폰 관리',
  right: () => `<button class="ib r" data-act="cp-new" aria-label="쿠폰 만들기">${icon('plus')}</button>`,
  render() {
    const issued = DB.issued.slice().sort((a, b) => b.issuedAt - a.issuedAt);
    return `
    <div class="page">
      <div class="grid2">
        <div class="metric"><small>쿠폰</small><b>${DB.coupons.length}개</b><p>사용 중 ${DB.coupons.filter(c => c.active).length}개</p></div>
        <div class="metric"><small>발급 / 사용</small><b>${DB.issued.length} / ${DB.issued.filter(x => x.used).length}</b><p>사용률 ${DB.issued.length ? Math.round(DB.issued.filter(x => x.used).length / DB.issued.length * 100) : 0}%</p></div>
      </div>
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>쿠폰 목록</h2><button data-act="cp-new">${icon('plus')}쿠폰 만들기</button></div>
      ${DB.coupons.length ? `<div class="list">${DB.coupons.map(cp => {
        const iss = DB.issued.filter(x => x.couponId === cp.id); const used = iss.filter(x => x.used).length;
        return `<button class="row" data-act="cp-open" data-id="${cp.id}">
          <span class="ri amber">${icon('coupon')}</span>
          <span class="w"><b>${e(cp.name)} ${cp.active ? '' : '<span class="pill">꺼짐</span>'}</b><p>${cp.type === 'percent' ? cp.value + '% 할인' : won(cp.value) + ' 할인'} · ${won(cp.minAmount || 0)} 이상 · ${cp.validUntil}까지</p></span>
          <span class="r">${iss.length}장 · ${used}사용</span>
        </button>`;
      }).join('')}</div>` : `<div class="card empty sm"><p>만든 쿠폰이 없어요.<br>오른쪽 위 + 로 쿠폰을 만들어 보세요.</p></div>`}

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>발급 내역</h2><span class="tiny muted">${issued.length}장</span></div>
      ${issued.length ? `<div class="list">${issued.map(x => {
        const c = custById(x.customerId); const cp = DB.coupons.find(k => k.id === x.couponId);
        return `<div class="row">${avatar(c ? c.name : '?', 'sm')}
          <span class="w"><b>${e(c ? c.name : '삭제된 고객')} · ${e(cp ? cp.name : '쿠폰')}</b><p>${ymd(new Date(x.issuedAt))} 발급</p></span>
          <span class="pill ${x.used ? 'line' : 'green'}">${x.used ? '사용함' : '사용 가능'}</span>
        </div>`;
      }).join('')}</div>` : `<div class="card empty sm"><p>아직 발급한 쿠폰이 없어요.</p></div>`}
    </div>`;
  },
};
ACT['cp-new'] = () => openCouponForm();
function openCouponForm() {
  openSheet('쿠폰 만들기', `<form id="shf" novalidate>
    <label class="f"><span>쿠폰 이름</span><input name="name" placeholder="예) 신규 고객 10,000원 할인"></label>
    <div class="two">
      <label class="f"><span>할인 방식</span><select name="type"><option value="amount">금액 할인</option><option value="percent">% 할인</option></select></label>
      <label class="f"><span>할인 값</span><input name="value" type="number" inputmode="numeric" placeholder="10000 또는 10"></label>
    </div>
    <div class="two">
      <label class="f"><span>최소 결제 금액</span><input name="minAmount" type="number" inputmode="numeric" value="30000"></label>
      <label class="f"><span>유효기간</span><input name="validUntil" type="date" value="${addDays(todayStr(), 30)}"></label>
    </div>
    <div class="ft"><button type="button" class="btn" data-act="sheet-close">취소</button><button type="submit" class="btn main">쿠폰 만들기</button></div>
  </form>`, fd => {
    const name = String(fd.get('name') || '').trim();
    const value = Math.round(Number(fd.get('value')) || 0);
    if (!name || value <= 0) { toast('이름과 할인 값을 넣어 주세요'); return false; }
    if (fd.get('type') === 'percent' && value > 100) { toast('할인율은 100% 이하로 넣어 주세요'); return false; }
    DB.coupons.unshift({ id: uid('cp'), name, type: fd.get('type') || 'amount', value, minAmount: Math.max(0, Math.round(Number(fd.get('minAmount')) || 0)), validUntil: fd.get('validUntil') || addDays(todayStr(), 30), active: true, createdAt: Date.now() });
    save(); toast('쿠폰을 만들었어요'); draw();
  });
}
ACT['cp-open'] = el => openCouponDetail(el.dataset.id);
function openCouponDetail(id) {
  const cp = DB.coupons.find(x => x.id === id); if (!cp) return;
  const iss = DB.issued.filter(x => x.couponId === cp.id);
  openSheet('쿠폰 상세', `
    <div class="card flat" style="margin-top:12px;box-shadow:none;background:var(--soft)">
      <b style="font-size:1.05rem">${e(cp.name)}</b>
      <div style="margin-top:8px">
        <div class="kv"><span>할인</span><b>${cp.type === 'percent' ? cp.value + '%' : won(cp.value)}</b></div>
        <div class="kv"><span>최소 결제</span><b>${won(cp.minAmount || 0)} 이상</b></div>
        <div class="kv"><span>유효기간</span><b>${cp.validUntil}까지</b></div>
        <div class="kv"><span>발급 / 사용</span><b>${iss.length}장 / ${iss.filter(x => x.used).length}장</b></div>
      </div>
    </div>
    <div class="tickrow" style="padding:14px 2px 0">
      <div class="w"><b>쿠폰 사용</b><p>끄면 POS에서 고를 수 없어요</p></div>
      <button class="switch" role="switch" aria-checked="${cp.active}" data-act="cp-toggle" data-id="${cp.id}" aria-label="쿠폰 사용 여부"></button>
    </div>
    <div class="sec"><h3>고객에게 발급</h3>
      ${DB.customers.length ? `<form id="shf">
        <div class="two" style="align-items:flex-end">
          <label class="f" style="margin-top:0"><span>고객</span><select name="customerId">${DB.customers.map(c => `<option value="${c.id}">${e(c.name)} · ${phoneFmt(c.phone)}</option>`).join('')}</select></label>
          <button type="submit" class="btn main sm" style="min-height:48px">발급</button>
        </div></form>` : `<p class="hint">고객을 먼저 등록해 주세요.</p>`}
    </div>
    <div class="ft">
      <button class="btn danger" data-act="cp-del" data-id="${cp.id}">${icon('trash')}삭제</button>
      <button class="btn" data-act="sheet-close">닫기</button>
    </div>`, fd => {
    const c = custById(fd.get('customerId'));
    if (!c) { toast('고객을 골라 주세요'); return false; }
    if (DB.issued.some(x => x.couponId === cp.id && x.customerId === c.id && !x.used)) { toast('이미 사용 가능한 쿠폰이 있어요'); return false; }
    DB.issued.unshift({ id: uid('is'), couponId: cp.id, customerId: c.id, issuedAt: Date.now(), used: false });
    save(); toast(`${c.name}님께 쿠폰을 발급했어요`); draw();
  });
}
ACT['cp-toggle'] = el => { const cp = DB.coupons.find(x => x.id === el.dataset.id); if (!cp) return; cp.active = !cp.active; save(); draw(); openCouponDetail(cp.id); };
ACT['cp-del'] = el => {
  const id = el.dataset.id;
  DB.coupons = DB.coupons.filter(x => x.id !== id);
  DB.issued = DB.issued.filter(x => x.couponId !== id);
  save(); closeSheet(); toast('쿠폰을 삭제했어요'); draw();
};

/* ═══════════════════════════════════════════════════════════
   11. 포인트 적립 설정
   ═══════════════════════════════════════════════════════════ */
PAGES.points = {
  title: () => '포인트 적립 설정',
  render() {
    const p = DB.points;
    return `
    <div class="page">
      <div class="card">
        <div class="two">
          <label class="f" style="margin-top:0"><span>적립률 (%)</span><input id="ptRate" type="number" inputmode="decimal" min="0" max="100" step="0.5" value="${p.rate}"></label>
          <label class="f" style="margin-top:0"><span>최소 결제 금액</span><input id="ptMin" type="number" inputmode="numeric" min="0" step="1000" value="${p.minAmount}"></label>
        </div>
        <div class="f"><span>적립 제외 결제수단</span>
          <div class="chips" style="margin-top:2px">
            ${[['cash', '현금'], ['transfer', '계좌이체']].map(([k, lb]) => `<button class="chip ${(p.exclude || []).includes(k) ? 'on' : ''}" data-act="pt-excl" data-k="${k}">${lb}</button>`).join('')}
          </div>
        </div>
        <button class="btn main full" style="margin-top:16px" data-act="pt-save">설정 저장</button>
      </div>
      <div class="card" style="margin-top:10px;background:var(--main-bg);box-shadow:none">
        <b class="tiny" style="color:var(--main-dark)">계산 예시</b>
        <p style="margin-top:6px;font-size:.9rem;line-height:1.6">${won((p.minAmount || 0) + (p.minAmount ? 0 : 50000))} 카드 결제 시 <b>${Math.floor(((p.minAmount || 0) || 50000) * (p.rate || 0) / 100)}P</b> 적립</p>
        <p class="hint">포인트는 결제 완료 화면에서 바로 고객에게 쌓여요. 고객 상세에서 보유 포인트를 확인할 수 있어요.</p>
      </div>
      <div class="card" style="margin-top:10px">
        <div class="kv"><span>현재 보유 포인트 합계</span><b>${won(DB.customers.reduce((a, c) => a + (c.points || 0), 0))}</b></div>
        <div class="kv"><span>지금까지 적립된 포인트</span><b>${num(paidPayments().reduce((a, p) => a + (p.pointsEarned || 0), 0))}P</b></div>
      </div>
    </div>`;
  },
};
ACT['pt-excl'] = el => {
  const k = el.dataset.k; const ex = DB.points.exclude || [];
  DB.points.exclude = ex.includes(k) ? ex.filter(x => x !== k) : [...ex, k];
  save(); draw();
};
ACT['pt-save'] = () => {
  const rate = Number($('#ptRate').value), min = Number($('#ptMin').value);
  if (!(rate >= 0 && rate <= 100)) { toast('적립률은 0~100 사이로 넣어 주세요'); return; }
  DB.points.rate = rate; DB.points.minAmount = Math.max(0, Math.round(min || 0));
  save(); toast('포인트 적립 설정을 저장했어요'); draw();
};

/* ═══════════════════════════════════════════════════════════
   12. 등급 설정
   ═══════════════════════════════════════════════════════════ */
const gradeScore = g => (g.isNew ? -1 : g.minSpend + g.minVisits * 1000);
PAGES.grades = {
  title: () => '등급 설정',
  right: () => `<button class="ib r" data-act="grade-new" aria-label="등급 추가">${icon('plus')}</button>`,
  render() {
    const list = DB.grades.slice().sort((a, b) => gradeScore(b) - gradeScore(a));
    const counts = {};
    DB.customers.forEach(c => { const g = gradeOf(c); counts[g.id] = (counts[g.id] || 0) + 1; });
    return `
    <div class="page">
      <p class="hint" style="margin:0 2px 10px">결제 금액이나 방문 횟수가 기준을 넘으면 자동으로 등급이 올라가요. 등급 할인은 POS 결제에 자동으로 적용돼요.</p>
      <div class="list">
        ${list.map(g => `<button class="row" data-act="grade-edit" data-id="${g.id}">
          <span class="avatar sm" style="background:${g.color}22;color:${g.color}">${icon('medal')}</span>
          <span class="w"><b>${e(g.name)} <span class="pill" style="background:${g.color}1f;color:${g.color}">${counts[g.id] || 0}명</span></b>
            <p>${g.isNew ? '첫 방문 전 고객' : `누적 ${won(g.minSpend)} 또는 ${g.minVisits}회 이상`}${g.discount ? ` · 할인 ${g.discount}%` : ''}</p></span>
          ${icon('chev', 'chev')}
        </button>`).join('')}
      </div>
      <button class="btn soft-blue full" style="margin-top:14px" data-act="grade-new">${icon('plus')}등급 추가</button>
    </div>`;
  },
};
ACT['grade-new'] = () => openGradeForm();
ACT['grade-edit'] = el => openGradeForm(el.dataset.id);
const GRADE_COLORS = ['#0e9f6e', '#3182f6', '#7c5cf0', '#d9952b', '#e5484d', '#0ea5e9', '#8b5cf6', '#64748b'];
function openGradeForm(id = null) {
  const g = id ? DB.grades.find(x => x.id === id) : null;
  openSheet(g ? '등급 수정' : '등급 추가', `<form id="shf" novalidate>
    <label class="f"><span>등급 이름</span><input name="name" value="${g ? e(g.name) : ''}" placeholder="예) 골드"></label>
    <div class="f"><span>등급 색</span>
      <div class="chips">${GRADE_COLORS.map(c => `<label style="flex:none;display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:12px;background:var(--soft);font-size:.8rem;font-weight:600;cursor:pointer">
        <input type="radio" name="color" value="${c}" ${g && g.color === c ? 'checked' : ''} style="width:18px;height:18px;accent-color:${c}"> <i style="width:10px;height:10px;border-radius:50%;background:${c};display:inline-block"></i></label>`).join('')}
      </div>
    </div>
    <div class="two">
      <label class="f"><span>자동 승급 금액 (원)</span><input name="minSpend" type="number" inputmode="numeric" value="${g ? g.minSpend : 0}"></label>
      <label class="f"><span>자동 승급 횟수</span><input name="minVisits" type="number" inputmode="numeric" value="${g ? g.minVisits : 0}"></label>
    </div>
    <label class="f"><span>등급 할인율 (%)</span><input name="discount" type="number" inputmode="decimal" min="0" max="100" step="0.5" value="${g ? g.discount : 0}"></label>
    <p class="hint">금액과 횟수 중 하나만 넘어도 승급돼요. 둘 다 0이면 아무 때나 이 등급이 될 수 있어요.</p>
    <div class="ft">
      ${g && DB.grades.length > 1 ? `<button type="button" class="btn danger" data-act="grade-del" data-id="${g.id}">${icon('trash')}</button>` : `<button type="button" class="btn" data-act="sheet-close">취소</button>`}
      <button type="submit" class="btn main">${g ? '수정 저장' : '저장'}</button>
    </div>
  </form>`, fd => {
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('등급 이름을 넣어 주세요'); return false; }
    const data = { name, color: fd.get('color') || GRADE_COLORS[1], minSpend: Math.max(0, Math.round(Number(fd.get('minSpend')) || 0)), minVisits: Math.max(0, Math.round(Number(fd.get('minVisits')) || 0)), discount: clamp(Number(fd.get('discount')) || 0, 0, 100) };
    if (g) Object.assign(g, data); else DB.grades.push(Object.assign({ id: uid('g') }, data));
    save(); toast(g ? '등급을 수정했어요' : '등급을 추가했어요'); draw();
  });
}
ACT['grade-del'] = el => {
  if (DB.grades.length <= 1) { toast('등급은 하나 이상 있어야 해요'); return; }
  const id = el.dataset.id;
  DB.grades = DB.grades.filter(x => x.id !== id);
  DB.customers.forEach(c => { if (c.gradeManual === id) c.gradeManual = null; });
  save(); closeSheet(); toast('등급을 삭제했어요'); draw();
};

/* ═══════════════════════════════════════════════════════════
   13. 프랜차이즈
   ═══════════════════════════════════════════════════════════ */
PAGES.franchise = {
  title: () => '프랜차이즈',
  right: () => `<button class="ib r" data-act="br-new" aria-label="지점 추가">${icon('plus')}</button>`,
  render() {
    const t = todayStr();
    const hs = homeStats();
    return `
    <div class="page">
      <div class="grid2">
        <div class="metric"><small>전체 매장</small><b>${1 + DB.branches.length}곳</b><p>본점 포함</p></div>
        <div class="metric"><small>본점 오늘 매출</small><b>${wonShort(hs.todayRev)}</b><p>오늘 예약 ${hs.todayBk}건</p></div>
      </div>
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>지점 목록</h2><button data-act="br-new">${icon('plus')}지점 추가</button></div>
      <div class="list">
        <div class="row">
          <span class="ri">${icon('building')}</span>
          <span class="w"><b>${e(DB.shop.name)} <span class="pill blue">본점</span></b><p>${e(DB.shop.owner)}${DB.shop.phone ? ' · ' + phoneFmt(DB.shop.phone) : ''}</p></span>
        </div>
        ${DB.branches.map(b => `<button class="row" data-act="br-edit" data-id="${b.id}">
          <span class="ri soft">${icon('building')}</span>
          <span class="w"><b>${e(b.name)}</b><p>${e(b.owner || '점주 미입력')}${b.phone ? ' · ' + phoneFmt(b.phone) : ''}${b.memo ? ' · ' + e(b.memo) : ''}</p></span>
          ${icon('chev', 'chev')}
        </button>`).join('')}
      </div>
      ${DB.branches.length ? '' : `<div class="card empty sm" style="margin-top:10px"><p>아직 등록한 지점이 없어요.<br>오른쪽 위 + 로 지점을 추가해 보세요.</p></div>`}
      <div class="card" style="margin-top:12px">
        <b class="tiny muted">지점 통합 관리 안내</b>
        <p class="hint" style="margin-top:6px">지점마다 따로 앱을 쓰는 대신, 이 화면에서 지점 정보를 한곳에 모아 둘 수 있어요. 본점 매출·고객·예약 현황은 바로 집계되고, 지점별 매출 연동은 지점 계정을 연결하면 자동으로 합쳐져요.</p>
      </div>
    </div>`;
  },
};
ACT['br-new'] = () => openBranchForm();
ACT['br-edit'] = el => openBranchForm(el.dataset.id);
function openBranchForm(id = null) {
  const b = id ? DB.branches.find(x => x.id === id) : null;
  openSheet(b ? '지점 수정' : '지점 추가', `<form id="shf" novalidate>
    <label class="f"><span>지점 이름</span><input name="name" value="${b ? e(b.name) : ''}" placeholder="예) 위어스 성수점"></label>
    <div class="two">
      <label class="f"><span>점주</span><input name="owner" value="${b ? e(b.owner || '') : ''}" placeholder="이름"></label>
      <label class="f"><span>전화</span><input name="phone" type="tel" value="${b ? e(b.phone || '') : ''}" placeholder="02-0000-0000"></label>
    </div>
    <label class="f"><span>메모</span><input name="memo" value="${b ? e(b.memo || '') : ''}" placeholder="예) 주 6일 영업"></label>
    <div class="ft">
      ${b ? `<button type="button" class="btn danger" data-act="br-del" data-id="${b.id}">${icon('trash')}</button>` : `<button type="button" class="btn" data-act="sheet-close">취소</button>`}
      <button type="submit" class="btn main">${b ? '수정 저장' : '추가'}</button>
    </div>
  </form>`, fd => {
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('지점 이름을 넣어 주세요'); return false; }
    const data = { name, owner: String(fd.get('owner') || '').trim(), phone: String(fd.get('phone') || '').trim(), memo: String(fd.get('memo') || '').trim() };
    if (b) Object.assign(b, data); else DB.branches.push(Object.assign({ id: uid('br') }, data));
    save(); toast(b ? '지점을 수정했어요' : '지점을 추가했어요'); draw();
  });
}
ACT['br-del'] = el => { DB.branches = DB.branches.filter(x => x.id !== el.dataset.id); save(); closeSheet(); toast('지점을 삭제했어요'); draw(); };

/* ═══════════════════════════════════════════════════════════
   14. 설정
   ═══════════════════════════════════════════════════════════ */
PAGES.settings = {
  title: () => '설정',
  render() {
    const st = DB.settings, sh = DB.shop;
    const srvOn = typeof SRV !== 'undefined' && SRV.on();
    const srvCfg = (typeof SRV !== 'undefined' && SRV.get()) || null;
    const srvCard = srvOn ? `
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>서버 연결</h2></div>
      <div class="card">
        <div class="srv-status">
          <span class="srv-dot ${SRV.isOffline() ? 'warn' : 'on'}"></span>
          <span>${e(SRV.statusLine())}</span>
        </div>
        <p class="hint" style="margin-top:6px">연결 계정: <b>${e((srvCfg && srvCfg.designerName) || (CUR && CUR.name) || '')}</b> 선생님</p>
        <div class="row-btn" style="margin-top:12px">
          <button class="btn main sm" data-act="srv-sync">지금 동기화</button>
          <button class="btn soft-blue sm" data-act="srv-migrate">기존 기록을 서버로 올리기</button>
        </div>
        <div class="row-btn" style="margin-top:8px">
          <button class="btn line sm" data-act="srv-pin">서버 PIN 변경</button>
          <button class="btn line sm" data-act="srv-sessions">다른 기기 로그아웃</button>
        </div>
        <button class="btn danger full sm" style="margin-top:8px" data-act="srv-off">연결 끊기</button>
      </div>` : `
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>서버 연결</h2></div>
      <div class="card">
        <div class="srv-status">
          <span class="srv-dot"></span>
          <span>지금은 이 기기에만 저장돼요</span>
        </div>
        <p class="hint" style="margin-top:6px">서버에 연결하면 폰을 바꿔도 기록이 남고, 손님과 실시간 상담톡·예약을 주고받을 수 있어요.</p>
        <button class="btn main full sm" style="margin-top:12px" data-act="srv-open">서버 연결·로그인</button>
      </div>`;
    return `
    <div class="page">
      ${srvCard}
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>백업 · 내보내기</h2></div>
      <div class="card">
        <p class="hint" style="margin-top:0">기록은 이 기기 브라우저에만 저장돼요. <b>폰을 바꾸거나 브라우저를 지우면 사라져요.</b> 가끔 백업 파일을 받아 두세요.</p>
        <div class="row-btn" style="margin-top:12px">
          <button class="btn main sm" data-act="export-all">${icon('download')}JSON 백업 받기</button>
          <label class="btn line sm">${icon('share')}JSON 복원<input type="file" accept="application/json,.json" hidden data-chg="backup-restore"></label>
        </div>
        <button class="btn line full sm" style="margin-top:8px" data-act="open-page" data-p="export">${icon('receipt')}CSV로 내보내기 (고객·예약·결제·경비)</button>
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>화면</h2></div>
      <div class="card">
        <div class="f" style="margin-top:0"><span>글씨 크기</span>
          <div class="seg">
            ${[['normal', '보통'], ['large', '크게'], ['xlarge', '아주 크게']].map(([k, lb]) => `<button class="${st.font === k ? 'on' : ''}" data-act="set-font" data-f="${k}">${lb}</button>`).join('')}
          </div>
        </div>
        <div class="tickrow" style="padding:14px 0 0">
          <div class="w"><b>다크 모드</b><p>어두운 곳에서도 눈이 편하게</p></div>
          <button class="switch" role="switch" aria-checked="${!!st.dark}" data-act="set-dark" aria-label="다크 모드"></button>
        </div>
        <div class="tickrow" style="padding:14px 0 0">
          <div class="w"><b>터치 진동·햅틱</b><p>누를 때 짧은 진동과 톡 소리, 살짝 눌리는 반응</p></div>
          <button class="switch" role="switch" aria-checked="${st.haptics !== false}" data-act="set-haptics" aria-label="터치 진동"></button>
        </div>
        <div class="tickrow" style="padding:14px 0 0">
          <div class="w"><b>알림</b><p>예약과 재고 알림 받기</p></div>
          <button class="switch" role="switch" aria-checked="${!!st.notif}" data-act="set-notif" aria-label="알림"></button>
        </div>
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>매장 정보</h2></div>
      <div class="card">
        <label class="f" style="margin-top:0"><span>매장 이름</span><input id="shName" value="${e(sh.name)}" placeholder="예) 성균 정님의 샵"></label>
        <div class="two">
          <label class="f"><span>대표자</span><input id="shOwner" value="${e(sh.owner)}"></label>
          <label class="f"><span>전화번호</span><input id="shPhone" type="tel" value="${e(sh.phone)}" placeholder="010-0000-0000"></label>
        </div>
        <label class="f"><span>주소</span><input id="shAddr" value="${e(sh.address)}" placeholder="매장 주소"></label>
        <label class="f"><span>사업자등록번호</span><input id="shBiz" inputmode="numeric" value="${e(sh.bizNo)}" placeholder="000-00-00000"></label>
        <label class="f"><span>매장 메모</span><textarea id="shMemo" placeholder="주차 안내, 찾아오는 길 등">${e(sh.memo)}</textarea></label>
        <button class="btn main full" style="margin-top:16px" data-act="shop-save">매장 정보 저장</button>
      </div>
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>선생님 · 잠금</h2></div>
      <div class="list">
        <div class="row">
          <span class="ri soft">${icon('user')}</span>
          <span class="w"><b>${e(CUR ? CUR.name : '')}</b><p>${e(CUR ? CUR.role || '디자이너' : '')} · ${e(DB.shop.name)}</p></span>
        </div>
        <button class="row" data-act="pin-change">
          <span class="ri soft">${icon('lock')}</span>
          <span class="w"><b>비밀번호 바꾸기</b><p>4자리 PIN</p></span>
          ${icon('chev', 'chev')}
        </button>
        <button class="row" data-act="switch-designer">
          <span class="ri soft">${icon('users')}</span>
          <span class="w"><b>다른 선생님으로 바꾸기</b><p>잠그고 첫 화면으로 돌아가요</p></span>
          ${icon('chev', 'chev')}
        </button>
      </div>
      <p class="hint" style="text-align:center;margin-top:12px">위어스 살롱 수첩 v6 · ${srvOn ? '서버에 저장돼요' : '데이터는 이 기기에만 저장돼요'}<br>${srvOn ? '이 기기에도 오프라인 사본이 함께 보관됩니다.' : '서버에 연결하면 여러 기기에서도 같은 데이터를 봅니다.'}</p>
    </div>`;
  },
};
let srvSheetMode = 'login';
let srvDesignersCache = [];
let srvPendingLocalDB = null;

function srvDesignerOptionsHtml() {
  if (!srvDesignersCache.length) {
    return `<option value="">위에서 [상태 확인]으로 선생님 목록을 불러와 주세요</option>`;
  }
  const curName = CUR ? CUR.name : '';
  return srvDesignersCache.map(d =>
    `<option value="${e(d.id)}" ${d.name === curName ? 'selected' : ''}>${e(d.name)} · ${e(d.role || '디자이너')}${d.shopName ? ' (' + e(d.shopName) + ')' : ''}</option>`
  ).join('');
}

function openSrvSheet(urlVal) {
  const u = urlVal !== undefined ? urlVal : ((typeof SRV !== 'undefined' && SRV.lastUrl()) || '');
  const isLogin = srvSheetMode !== 'register';
  openSheet('서버 연결', `
    <p class="lead">위어스 서버(Cloudflare Workers) 주소를 넣고 로그인하거나 새로 가입해요.</p>
    <label class="f"><span>서버 주소</span>
      <input id="srvUrl" type="url" value="${e(u)}" placeholder="https://weus-salon-api.계정.workers.dev">
    </label>
    <div class="row-btn" style="margin-top:10px">
      <button type="button" class="btn line sm" data-act="srv-health">상태 확인</button>
      <button type="button" class="btn line sm" data-act="srv-load-des">선생님 목록 불러오기</button>
    </div>
    <div class="seg" style="margin-top:14px">
      <button type="button" class="${isLogin ? 'on' : ''}" data-act="srv-mode" data-m="login">서버에 등록된 선생님으로 로그인</button>
      <button type="button" class="${!isLogin ? 'on' : ''}" data-act="srv-mode" data-m="register">새 선생님으로 서버 가입</button>
    </div>
    ${isLogin ? `
    <form id="shf" novalidate>
      <label class="f"><span>선생님</span>
        <select name="designerId" id="srvDesSelect">${srvDesignerOptionsHtml()}</select>
      </label>
      <label class="f"><span>4자리 비밀번호 (PIN)</span>
        <input name="pin" type="password" inputmode="numeric" maxlength="8" placeholder="0000">
      </label>
      <label class="tickrow" style="padding:12px 2px 0">
        <span class="w"><b>이 기기 신뢰</b><p>30일 동안 로그인 상태를 유지해요</p></span>
        <input type="checkbox" name="trust" checked style="width:24px;height:24px;accent-color:var(--main)">
      </label>
      <div class="ft">
        <button type="button" class="btn" data-act="sheet-close">취소</button>
        <button type="submit" class="btn main">로그인</button>
      </div>
    </form>` : `
    <form id="shf" novalidate>
      <label class="f"><span>이름</span><input name="name" value="${e(CUR ? CUR.name : '')}" placeholder="예) 정성군"></label>
      <div class="two">
        <label class="f"><span>직함</span><input name="role" value="${e(CUR ? (CUR.role || '디자이너') : '디자이너')}"></label>
        <label class="f"><span>매장 이름</span><input name="shopName" value="${e(DB && DB.shop ? DB.shop.name : '')}" placeholder="예) 위어스 헤어"></label>
      </div>
      <div class="two">
        <label class="f"><span>4자리 비밀번호</span><input name="pin" type="password" inputmode="numeric" maxlength="8" placeholder="0000"></label>
        <label class="f"><span>PIN 확인</span><input name="pin2" type="password" inputmode="numeric" maxlength="8" placeholder="0000"></label>
      </div>
      <label class="tickrow" style="padding:12px 2px 0">
        <span class="w"><b>이 기기 신뢰</b><p>30일 동안 로그인 상태를 유지해요</p></span>
        <input type="checkbox" name="trust" checked style="width:24px;height:24px;accent-color:var(--main)">
      </label>
      <div class="ft">
        <button type="button" class="btn" data-act="sheet-close">취소</button>
        <button type="submit" class="btn main">가입하고 연결</button>
      </div>
    </form>`}
  `, fd => {
    const urlInput = ($('#srvUrl') ? $('#srvUrl').value : '').trim();
    if (!urlInput) { toast('서버 주소를 넣어 주세요'); return false; }
    if (isLogin) {
      const designerId = String(fd.get('designerId') || '').trim();
      const pin = String(fd.get('pin') || '').trim();
      const trust = !!fd.get('trust');
      if (!designerId) { toast('먼저 [상태 확인]이나 [선생님 목록 불러오기]로 선생님을 골라 주세요'); return false; }
      if (!pin) { toast('비밀번호를 넣어 주세요'); return false; }
      doSrvConnect('login', urlInput, { designerId, pin, trust });
      return false;
    } else {
      const name = String(fd.get('name') || '').trim();
      const role = String(fd.get('role') || '디자이너').trim() || '디자이너';
      const shopName = String(fd.get('shopName') || '').trim() || (name + '님의 샵');
      const pin = String(fd.get('pin') || '').trim();
      const pin2 = String(fd.get('pin2') || '').trim();
      const trust = !!fd.get('trust');
      if (!name) { toast('이름을 넣어 주세요'); return false; }
      if (!/^\d{4,8}$/.test(pin)) { toast('비밀번호는 숫자 4자리로 넣어 주세요'); return false; }
      if (pin !== pin2) { toast('비밀번호가 서로 달라요'); return false; }
      doSrvConnect('register', urlInput, { name, role, shopName, pin, trust });
      return false;
    }
  });
  if (u && isLogin && !srvDesignersCache.length) {
    loadSrvDesignersQuiet(u);
  }
}

async function loadSrvDesignersQuiet(url) {
  try {
    srvDesignersCache = await SRV.designers(url);
    const sel = $('#srvDesSelect');
    if (sel) sel.innerHTML = srvDesignerOptionsHtml();
  } catch (_) {}
}

async function doSrvConnect(kind, url, payload) {
  const localCopy = DB ? JSON.parse(JSON.stringify(DB)) : null;
  const localCustN = (localCopy && Array.isArray(localCopy.customers)) ? localCopy.customers.length : 0;
  const hasLocal = !!(localCopy && (localCustN > 0 || (localCopy.bookings && localCopy.bookings.length > 0) || (localCopy.payments && localCopy.payments.length > 0)));
  try {
    if (kind === 'login') await SRV.login(url, payload.designerId, payload.pin, payload.trust);
    else await SRV.register(url, payload);
    toast('서버 데이터를 불러올게요…');
    await SRV.bootstrap();
    closeSheet();
    draw();
    if (hasLocal) {
      srvPendingLocalDB = localCopy;
      openSheet('기존 기록을 서버로 올릴까요?', `
        <p class="lead">이 기기의 기록 <b>${localCustN}명</b>의 손님(예약 ${(localCopy.bookings || []).length}건 · 결제 ${(localCopy.payments || []).length}건)을 서버로 올릴까요?<br>올리지 않으면 서버 데이터만 사용합니다.</p>
        <div class="ft">
          <button type="button" class="btn" data-act="srv-init-skip">서버 데이터만 쓰기</button>
          <button type="button" class="btn main" data-act="srv-init-migrate">서버로 올리기</button>
        </div>`);
    }
  } catch (err) {
    toast((err && err.message) || '서버 연결에 실패했어요');
  }
}

ACT['srv-open'] = () => {
  srvSheetMode = 'login';
  srvDesignersCache = [];
  openSrvSheet();
};
ACT['srv-mode'] = el => {
  const curUrl = $('#srvUrl') ? $('#srvUrl').value.trim() : '';
  srvSheetMode = el.dataset.m === 'register' ? 'register' : 'login';
  openSrvSheet(curUrl);
};
ACT['srv-health'] = async () => {
  const u = ($('#srvUrl') ? $('#srvUrl').value : '').trim();
  if (!u) { toast('서버 주소를 먼저 넣어 주세요'); return; }
  try {
    const h = await SRV.health(u);
    if (h && h.ok) {
      toast(`서버 정상 · 저장소 ${h.storage || 'd1'}`);
      await loadSrvDesignersQuiet(u);
    } else {
      toast('서버 응답이 정상이 아니에요');
    }
  } catch (err) {
    toast((err && err.message) || '서버에 닿지 않아요');
  }
};
ACT['srv-load-des'] = async () => {
  const u = ($('#srvUrl') ? $('#srvUrl').value : '').trim();
  if (!u) { toast('서버 주소를 먼저 넣어 주세요'); return; }
  try {
    srvDesignersCache = await SRV.designers(u);
    const sel = $('#srvDesSelect');
    if (sel) sel.innerHTML = srvDesignerOptionsHtml();
    toast(srvDesignersCache.length ? `등록된 선생님 ${srvDesignersCache.length}명을 불러왔어요` : '아직 등록된 선생님이 없어요. 새 선생님으로 가입해 주세요');
  } catch (err) {
    toast((err && err.message) || '선생님 목록을 불러오지 못했어요');
  }
};
ACT['srv-init-skip'] = () => { srvPendingLocalDB = null; closeSheet(); };
ACT['srv-init-migrate'] = async () => {
  const copy = srvPendingLocalDB;
  srvPendingLocalDB = null;
  closeSheet();
  if (!copy) return;
  try {
    await SRV.migrate(copy);
  } catch (err) {
    toast((err && err.message) || '기록을 올리지 못했어요');
  }
};
ACT['srv-sync'] = async () => {
  if (typeof SRV === 'undefined' || !SRV.on()) return;
  try {
    await SRV.push();
    const ok = await SRV.pull();
    if (ok) toast('서버와 맞췄어요');
    else toast('동기화하지 못했어요. 연결을 확인해 주세요.');
    draw();
  } catch (err) {
    toast((err && err.message) || '동기화에 실패했어요');
  }
};
ACT['srv-migrate'] = () => {
  if (typeof SRV === 'undefined' || !SRV.on()) return;
  openSheet('기존 기록을 서버로 올리기', `
    <p class="lead">지금 이 기기의 손님 <b>${DB.customers.length}명</b> · 결제 <b>${DB.payments.length}건</b> · 예약 <b>${DB.bookings.length}건</b>을 서버로 올릴까요?<br>같은 기록은 덮어쓰고 서버에만 있는 기록은 그대로 유지돼요.</p>
    <div class="ft">
      <button type="button" class="btn" data-act="sheet-close">취소</button>
      <button type="button" class="btn main" data-act="srv-migrate-yes">올리기</button>
    </div>`);
};
ACT['srv-migrate-yes'] = async () => {
  closeSheet();
  try {
    await SRV.migrate();
  } catch (err) {
    toast((err && err.message) || '서버로 올리지 못했어요');
  }
};
ACT['srv-off'] = () => {
  openSheet('서버 연결을 끊을까요?', `
    <p class="lead">서버에 저장된 기록은 그대로 남고, 이 기기는 다시 기기 단독 저장 모드로 동작해요.</p>
    <div class="ft">
      <button type="button" class="btn" data-act="sheet-close">취소</button>
      <button type="button" class="btn danger" data-act="srv-off-yes">연결 끊기</button>
    </div>`);
};
ACT['srv-off-yes'] = async () => {
  closeSheet();
  await SRV.disconnect();
  toast('서버 연결을 끊었어요');
};
ACT['srv-pin'] = () => {
  if (typeof SRV === 'undefined' || !SRV.on()) return;
  openSheet('서버 비밀번호(PIN) 바꾸기', `
    <form id="shf" novalidate>
      <label class="f"><span>지금 서버 PIN</span><input name="old" type="password" inputmode="numeric" maxlength="8" placeholder="0000"></label>
      <div class="two">
        <label class="f"><span>새 PIN (4자리)</span><input name="pin" type="password" inputmode="numeric" maxlength="8" placeholder="0000"></label>
        <label class="f"><span>한 번 더</span><input name="pin2" type="password" inputmode="numeric" maxlength="8" placeholder="0000"></label>
      </div>
      <label class="tickrow" style="padding:12px 2px 0">
        <span class="w"><b>다른 기기 모두 로그아웃</b><p>새 PIN으로 바꿀 때 다른 기기 세션을 해제해요</p></span>
        <input type="checkbox" name="logoutOthers" checked style="width:24px;height:24px;accent-color:var(--main)">
      </label>
      <div class="ft">
        <button type="button" class="btn" data-act="sheet-close">취소</button>
        <button type="submit" class="btn main">바꾸기</button>
      </div>
    </form>`, fd => {
    const old = String(fd.get('old') || '').trim();
    const pin = String(fd.get('pin') || '').trim();
    const pin2 = String(fd.get('pin2') || '').trim();
    const logoutOthers = !!fd.get('logoutOthers');
    if (!old) { toast('지금 서버 PIN을 넣어 주세요'); return false; }
    if (!/^\d{4,8}$/.test(pin)) { toast('새 PIN은 숫자 4자리로 넣어 주세요'); return false; }
    if (pin !== pin2) { toast('새 PIN이 서로 달라요'); return false; }
    SRV.changePin(old, pin, logoutOthers).then(() => {
      closeSheet();
      toast('서버 비밀번호를 바꿨어요');
    }).catch(err => {
      toast((err && err.message) || '비밀번호를 바꾸지 못했어요');
    });
    return false;
  });
};
function renderSrvSessionsHtml(sessions) {
  if (!sessions || !sessions.length) return `<p class="hint">열려 있는 세션이 없어요.</p>`;
  return `<div class="list" style="margin-top:10px">${sessions.map(s => `
    <div class="row">
      <span class="w">
        <b>${e(s.deviceName || '기기')} ${s.current ? '<span class="pill blue">이 기기</span>' : ''} ${s.trusted ? '<span class="pill green">신뢰</span>' : ''}</b>
        <p>마지막 접속 ${s.lastSeenAt ? dayShort(ymd(new Date(Number(s.lastSeenAt)))) : '—'}</p>
      </span>
      ${s.current ? '' : `<button type="button" class="btn xs danger" data-act="srv-sess-del" data-id="${e(s.id)}">해제</button>`}
    </div>`).join('')}</div>`;
}
ACT['srv-sessions'] = async () => {
  if (typeof SRV === 'undefined' || !SRV.on()) return;
  try {
    const sessions = await SRV.listSessions();
    const others = sessions.filter(s => !s.current).length;
    openSheet('로그인된 기기 관리', `
      <p class="lead">현재 서버 계정에 로그인된 기기 목록이에요.</p>
      <div id="srvSessList">${renderSrvSessionsHtml(sessions)}</div>
      <div class="ft">
        <button type="button" class="btn" data-act="sheet-close">닫기</button>
        ${others ? `<button type="button" class="btn danger" data-act="srv-sess-others">다른 기기 모두 로그아웃 (${others})</button>` : ''}
      </div>`);
  } catch (err) {
    toast((err && err.message) || '기기 목록을 불러오지 못했어요');
  }
};
ACT['srv-sess-del'] = async el => {
  try {
    await SRV.revokeSession(el.dataset.id);
    toast('기기 로그인을 해제했어요');
    const sessions = await SRV.listSessions();
    const box = $('#srvSessList');
    if (box) box.innerHTML = renderSrvSessionsHtml(sessions);
  } catch (err) {
    toast((err && err.message) || '해제하지 못했어요');
  }
};
ACT['srv-sess-others'] = async () => {
  try {
    const r = await SRV.revokeOtherSessions();
    closeSheet();
    toast(`다른 기기 ${r.revoked || 0}곳을 로그아웃했어요`);
  } catch (err) {
    toast((err && err.message) || '로그아웃하지 못했어요');
  }
};
let pendingRestore = null;
CHG['backup-restore'] = el => {
  const file = el.files && el.files[0]; if (!file) return;
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const d = JSON.parse(fr.result);
      if (!d || typeof d !== 'object' || !Array.isArray(d.customers) || !Array.isArray(d.bookings)) { toast('위어스 백업 파일이 아니에요'); return; }
      pendingRestore = d;
      openSheet('백업에서 되돌릴까요?', `<p class="lead">지금 ${CUR ? CUR.name : ''} 선생님 수첩의 기록이 백업 파일 내용으로 바뀌어요.</p>
        <div class="ft"><button class="btn" data-act="sheet-close">취소</button><button class="btn main" data-act="backup-restore-yes">되돌리기</button></div>`);
    } catch (_) { toast('파일을 읽지 못했어요'); }
  };
  fr.readAsText(file);
  el.value = '';
};
ACT['backup-restore-yes'] = () => {
  if (!pendingRestore) return;
  DB = normalizeDB(pendingRestore); pendingRestore = null;
  save(); closeSheet(); applyPrefs(); toast('백업에서 되돌렸어요'); draw();
};
ACT['pin-change'] = () => {
  openSheet('비밀번호 바꾸기', `<form id="shf" novalidate>
    <label class="f"><span>지금 비밀번호</span><input name="old" inputmode="numeric" maxlength="4" placeholder="0000"></label>
    <div class="two">
      <label class="f"><span>새 비밀번호</span><input name="pin" inputmode="numeric" maxlength="4" placeholder="0000"></label>
      <label class="f"><span>한 번 더</span><input name="pin2" inputmode="numeric" maxlength="4" placeholder="0000"></label>
    </div>
    <div class="ft"><button type="button" class="btn" data-act="sheet-close">취소</button><button type="submit" class="btn main">바꾸기</button></div>
  </form>`, fd => {
    const old = String(fd.get('old') || '').trim(), pin = String(fd.get('pin') || '').trim(), pin2 = String(fd.get('pin2') || '').trim();
    if (!CUR || old !== String(CUR.pin)) { toast('지금 비밀번호가 맞지 않아요'); return false; }
    if (!/^\d{4}$/.test(pin)) { toast('새 비밀번호는 숫자 4자리로 넣어 주세요'); return false; }
    if (pin !== pin2) { toast('새 비밀번호가 서로 달라요'); return false; }
    const list = getDesigners(); const d = list.find(x => x.id === CUR.id); if (d) d.pin = pin;
    saveDesigners(list); CUR.pin = pin; toast('비밀번호를 바꿨어요'); draw();
  });
};
ACT['set-font'] = el => { DB.settings.font = el.dataset.f; save(); applyPrefs(); draw(); };
ACT['set-dark'] = () => { DB.settings.dark = !DB.settings.dark; save(); applyPrefs(); draw(); };
ACT['set-haptics'] = () => { DB.settings.haptics = DB.settings.haptics === false; save(); if (DB.settings.haptics) haptic('confirm'); draw(); };
ACT['set-notif'] = () => { DB.settings.notif = !DB.settings.notif; save(); draw(); };
ACT['shop-save'] = () => {
  const name = $('#shName').value.trim();
  if (!name) { toast('매장 이름을 넣어 주세요'); return; }
  DB.shop.name = name; DB.shop.owner = $('#shOwner').value.trim(); DB.shop.phone = $('#shPhone').value.trim();
  DB.shop.address = $('#shAddr').value.trim(); DB.shop.bizNo = $('#shBiz').value.trim(); DB.shop.memo = $('#shMemo').value.trim();
  DB.checklist.shop = true;
  save(); toast('매장 정보를 저장했어요'); draw();
};

/* ═══════════════════════════════════════════════════════════
   15. 서류 관리
   ═══════════════════════════════════════════════════════════ */
const DOC_CATS = ['사업자등록증', '계약서', '보험', '기타'];
PAGES.docs = {
  title: () => '서류 관리',
  right: () => `<button class="ib r" data-act="doc-new" aria-label="서류 기록 추가">${icon('plus')}</button>`,
  render() {
    const list = DB.docs.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    return `
    <div class="page">
      <div class="card" style="display:flex;align-items:center;gap:10px">
        <span class="ri" style="width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:var(--main-bg);color:var(--main)">${icon('folder')}</span>
        <div style="flex:1"><b style="font-size:.95rem">보관 중인 서류 ${list.length}건</b><p class="tiny muted">서류 이름·종류·날짜·메모를 기록해 두세요</p></div>
      </div>
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>서류 목록</h2><button data-act="doc-new">${icon('plus')}서류 기록</button></div>
      ${list.length ? `<div class="list">${list.map(d => `<button class="row" data-act="doc-edit" data-id="${d.id}">
        <span class="ri soft">${icon('folder')}</span>
        <span class="w"><b>${e(d.name)}</b><p>${e(d.cat)} · ${d.date}${d.memo ? ' · ' + e(d.memo) : ''}</p></span>
        ${icon('chev', 'chev')}
      </button>`).join('')}</div>` : `<div class="card empty sm"><p>기록한 서류가 없어요.<br>사업자등록증·계약서·보험을 정리해 두세요.</p></div>`}
      <p class="hint" style="margin-top:12px">사진 원본 보관은 서버 저장 공간이 필요해 아직 지원하지 않아요. 지금은 서류 이름과 내용, 갱신 날짜를 기록해 둘 수 있어요.</p>
    </div>`;
  },
};
ACT['doc-new'] = () => openDocForm();
ACT['doc-edit'] = el => openDocForm(el.dataset.id);
function openDocForm(id = null) {
  const d = id ? DB.docs.find(x => x.id === id) : null;
  openSheet(d ? '서류 수정' : '서류 기록 추가', `<form id="shf" novalidate>
    <label class="f"><span>서류 이름</span><input name="name" value="${d ? e(d.name) : ''}" placeholder="예) 사업자등록증"></label>
    <div class="two">
      <label class="f"><span>종류</span><select name="cat">${DOC_CATS.map(c => `<option ${d && d.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="f"><span>날짜</span><input name="date" type="date" value="${d ? d.date : todayStr()}"></label>
    </div>
    <label class="f"><span>메모</span><input name="memo" value="${d ? e(d.memo || '') : ''}" placeholder="예) 2024년 발급본 · 갱신 2026년"></label>
    <div class="ft">
      ${d ? `<button type="button" class="btn danger" data-act="doc-del" data-id="${d.id}">${icon('trash')}</button>` : `<button type="button" class="btn" data-act="sheet-close">취소</button>`}
      <button type="submit" class="btn main">${d ? '수정 저장' : '저장'}</button>
    </div>
  </form>`, fd => {
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('서류 이름을 넣어 주세요'); return false; }
    const data = { name, cat: fd.get('cat') || '기타', date: fd.get('date') || todayStr(), memo: String(fd.get('memo') || '').trim() };
    if (d) Object.assign(d, data); else DB.docs.push(Object.assign({ id: uid('d') }, data));
    save(); toast(d ? '서류를 수정했어요' : '서류를 기록했어요'); draw();
  });
}
ACT['doc-del'] = el => { DB.docs = DB.docs.filter(x => x.id !== el.dataset.id); save(); closeSheet(); toast('서류를 삭제했어요'); draw(); };

/* ═══════════════════════════════════════════════════════════
   16. 데이터 내보내기
   ═══════════════════════════════════════════════════════════ */
function csvDownload(filename, rows) {
  const csv = '\uFEFF' + rows.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  try {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    toast('CSV 파일을 내려받았어요');
  } catch (_) { toast('내보내지 못했어요'); }
}
PAGES.export = {
  title: () => '데이터 내보내기',
  render() {
    const t = todayStr().replace(/-/g, '');
    const cards = [
      ['cust', '고객', DB.customers.length + '명', '이름, 전화번호, 등급, 포인트, 방문·결제 요약, 메모', 'users'],
      ['book', '예약', DB.bookings.length + '건', '날짜, 시간, 고객, 시술, 담당, 상태, 금액', 'cal'],
      ['pay', '결제', DB.payments.length + '건', '일시, 고객, 항목, 할인, 포인트, 결제수단, 금액', 'card'],
      ['exp', '경비', DB.expenses.length + '건', '날짜, 카테고리, 내용, 금액', 'wallet'],
    ];
    return `
    <div class="page">
      <p class="hint" style="margin:0 2px 10px">엑셀에서 바로 열리는 CSV 파일로 받아요. 오늘 날짜가 파일 이름에 들어가요.</p>
      <div class="list">
        ${cards.map(([k, name, cnt, desc, ic]) => `<div class="row">
          <span class="ri soft">${icon(ic)}</span>
          <span class="w"><b>${name} <span class="pill">${cnt}</span></b><p>${desc}</p></span>
          <button class="btn xs main" data-act="export-csv" data-k="${k}">${icon('download')}CSV</button>
        </div>`).join('')}
      </div>
      <div class="card" style="margin-top:12px">
        <b class="tiny muted">전체 백업</b>
        <p class="hint" style="margin-top:6px">지금 기기에 저장된 모든 기록을 파일 하나로 받아 둘 수 있어요.</p>
        <button class="btn line full sm" style="margin-top:10px" data-act="export-all">전체 백업 파일 받기 (JSON)</button>
      </div>
    </div>`;
  },
};
ACT['export-csv'] = el => {
  const k = el.dataset.k;
  const t = todayStr().replace(/-/g, '');
  if (k === 'cust') {
    csvDownload(`위어스_고객_${t}.csv`, [['이름', '전화번호', '등급', '유입채널', '보유포인트', '방문횟수', '누적결제', '최근방문', '등록일', '메모'], ...DB.customers.map(c => { const a = custAgg(c.id); return [c.name, c.phone, gradeOf(c).name, c.channel, c.points, a.visits, a.total, a.lastVisit || '', ymd(new Date(c.createdAt)), c.memo]; })]);
  } else if (k === 'book') {
    csvDownload(`위어스_예약_${t}.csv`, [['날짜', '시간', '고객', '시술', '담당', '상태', '금액', '메모'], ...DB.bookings.slice().sort((a, b) => (a.date + a.time > b.date + b.time ? 1 : -1)).map(b => [b.date, b.time, b.customerName, b.serviceName, (staffById(b.staffId) || {}).name || '', BK_ST[b.status], b.price, b.memo || ''])]);
  } else if (k === 'pay') {
    csvDownload(`위어스_결제_${t}.csv`, [['일시', '고객', '항목', '정가', '할인', '포인트사용', '결제금액', '결제수단', '적립포인트'], ...DB.payments.map(p => [new Date(p.at).toLocaleString('ko-KR'), p.customerName, payItemsLabel(p), p.gross, p.discount || 0, p.pointsUsed || 0, p.total, PAY_M[p.method] || p.method, p.pointsEarned || 0])]);
  } else {
    csvDownload(`위어스_경비_${t}.csv`, [['날짜', '카테고리', '내용', '금액'], ...DB.expenses.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).map(x => [x.date, x.cat, x.title, x.amount])]);
  }
};
ACT['export-all'] = () => {
  try {
    const blob = new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `위어스_전체백업_${todayStr().replace(/-/g, '')}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    toast('백업 파일을 내려받았어요');
  } catch (_) { toast('내보내지 못했어요'); }
};

/* ═══════════════════════════════════════════════════════════
   17. 네이버 예약 연동
   ═══════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════
   17. 네이버 예약 연동 (v6)
   ═══════════════════════════════════════════════════════════ */
function parseNaverReservation(text) {
  const raw = String(text || '').replace(/\r/g, '').trim();
  if (!raw) return null;
  const out = { name: '', date: '', time: '', service: '', phone: '', memo: '네이버 예약 붙여넣기' };
  const nameM = raw.match(/(?:예약자|고객명|이름|성함|예약자명)\s*[:：]?\s*([가-힣]{2,5})(?:\s*님)?/) || raw.match(/([가-힣]{2,5})\s*님/) || raw.match(/([가-힣]{2,4})\s*$/m);
  if (nameM) out.name = nameM[1];
  const phM = raw.match(/(01[016789])[-.\s]?(\d{3,4})[-.\s]?(\d{4})/);
  if (phM) out.phone = `${phM[1]}-${phM[2]}-${phM[3]}`;
  // 날짜
  const t = todayStr();
  const iso = raw.match(/(20\d{2})[-./]\s*(\d{1,2})[-./]\s*(\d{1,2})/);
  const ko = raw.match(/(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일/);
  const md = raw.match(/(?:^|\s|\D)(\d{1,2})[./](\d{1,2})(?=\s|\(|\)|$)/);
  if (/오늘/.test(raw)) out.date = t;
  else if (/내일/.test(raw)) out.date = addDays(t, 1);
  else if (/모레/.test(raw)) out.date = addDays(t, 2);
  else if (iso) out.date = `${iso[1]}-${p2(+iso[2])}-${p2(+iso[3])}`;
  else if (ko) out.date = `${ko[1] || t.slice(0, 4)}-${p2(+ko[2])}-${p2(+ko[3])}`;
  else if (md) out.date = `${t.slice(0, 4)}-${p2(+md[1])}-${p2(+md[2])}`;
  // 오늘보다 한참 지난 날짜(연도 없는 '1월 3일' 등)는 내년으로 넘긴다
  if (out.date && out.date < addDays(t, -30)) out.date = `${Number(out.date.slice(0, 4)) + 1}${out.date.slice(4)}`;
  // 시간
  const tm = raw.match(/(오전|오후|AM|PM|am|pm)?\s*(\d{1,2})\s*(?::|시)\s*(\d{1,2})?\s*분?/);
  if (tm) {
    let hh = +tm[2], mm = +(tm[3] || 0);
    const ap = (tm[1] || '').toLowerCase();
    if ((ap === '오후' || ap === 'pm') && hh < 12) hh += 12;
    if ((ap === '오전' || ap === 'am') && hh === 12) hh = 0;
    if (hh >= 0 && hh < 24 && mm < 60) out.time = `${p2(hh)}:${p2(mm)}`;
  }
  // 시술: 등록된 시술 이름을 먼저 찾고, 없으면 '시술:' 줄이나 키워드로
  const svcs = (DB.services || []).slice().sort((a, b) => b.name.length - a.name.length);
  const found = svcs.find(x => raw.includes(x.name));
  if (found) out.service = found.name;
  else {
    const sm = raw.match(/(?:시술|메뉴|상품|서비스명?)\s*[:：]\s*([^\n|]+)/);
    if (sm) out.service = sm[1].trim().slice(0, 30);
    else {
      const kw = raw.match(/(뿌리\s?염색|염색|클리닉|다운펌|펌|커트)/);
      if (kw) out.service = kw[1].replace(/\s/g, '');
    }
  }
  const memoM = raw.match(/(?:요청|메모|남기신\s?말)\s*[:：]\s*([^\n]+)/);
  if (memoM) out.memo = memoM[1].trim().slice(0, 60);
  if (!out.name && !out.date) return null;
  return out;
}
function bookingOverlaps(date, time, serviceId) {
  const toMin = tm => { const [h, m] = String(tm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  const dur = (svcById(serviceId) || {}).min || 60;
  const a1 = toMin(time), a2 = a1 + dur;
  return DB.bookings.filter(b => b.date === date && b.status !== 'canceled').filter(b => {
    const d2 = (svcById(b.serviceId) || {}).min || 60;
    const b1 = toMin(b.time), b2 = b1 + d2;
    return a1 < b2 && b1 < a2;
  });
}
PAGES.naver = {
  title: () => '네이버 예약 연동',
  render() {
    const n = DB.naver;
    const pv = S.naverParse;
    let preview = '';
    if (pv && pv !== 'fail') {
      const matchSvc = (DB.services || []).find(x => x.name === pv.service || (pv.service && (x.name.includes(pv.service) || pv.service.includes(x.name))));
      const svcId = matchSvc ? matchSvc.id : (DB.services[0] || {}).id;
      const over = pv.date && pv.time ? bookingOverlaps(pv.date, pv.time, svcId) : [];
      preview = `<div class="nv-preview">
        <b>이렇게 읽었어요. 틀린 곳은 고쳐 주세요.</b>
        <label class="f"><span>손님 이름</span><input id="nvName" value="${e(pv.name || '')}" placeholder="이름"></label>
        <div class="two">
          <label class="f"><span>날짜</span><input id="nvDate" type="date" value="${e(pv.date || '')}"></label>
          <label class="f"><span>시간</span><input id="nvTime" type="time" value="${e(pv.time || '')}"></label>
        </div>
        <label class="f"><span>시술</span><select id="nvSvc">
          ${(DB.services || []).map(x => `<option value="${x.id}" data-name="${e(x.name)}" ${matchSvc && matchSvc.id === x.id ? 'selected' : ''}>${e(x.name)} · ${won(x.price)}</option>`).join('')}
          ${!matchSvc && pv.service ? `<option value="__custom" data-name="${e(pv.service)}" selected>${e(pv.service)} (목록에 없음)</option>` : ''}
        </select></label>
        <label class="f"><span>전화번호</span><input id="nvPhone" type="tel" value="${e(pv.phone || '')}"></label>
        <label class="f"><span>메모</span><input id="nvMemo" value="${e(pv.memo || '')}"></label>
        ${over.length ? `<div class="nv-warn">${icon('info')}<p><b>같은 시간에 이미 예약이 있어요.</b> ${over.map(b => `${e(b.time)} ${e(b.customerName)} ${e(b.serviceName)}`).join(' / ')}</p></div>` : `<p class="hint" style="color:var(--green)">시간이 겹치는 예약은 없어요.</p>`}
        <button class="btn ${over.length ? 'line' : 'main'} full" style="margin-top:10px" data-act="naver-import">${over.length ? '겹쳐도 그대로 등록' : '예약으로 등록'}</button>
      </div>`;
    } else if (pv === 'fail') {
      preview = `<div class="nv-warn" style="margin-top:12px">${icon('info')}<p>날짜와 손님 이름을 찾지 못했어요. 직접 입력해서 등록해 주세요.</p></div>
        <button class="btn line full" style="margin-top:10px" data-act="naver-manual">직접 입력으로 등록</button>`;
    }
    return `
    <div class="page">
      <div class="card">
        <b class="nv-t">내 네이버 예약 페이지</b>
        <label class="f"><span>네이버 예약 또는 스마트플레이스 주소</span><input id="nvLink" type="url" value="${e(n.link || '')}" placeholder="https://booking.naver.com/... 또는 https://m.place.naver.com/..."></label>
        <div class="row-btn" style="margin-top:10px">
          <button class="btn main" data-act="naver-open">${icon('globe')}페이지 열기</button>
          <button class="btn line" data-act="naver-save">${icon('check')}주소 저장</button>
        </div>
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>① 지금 바로: 예약 알림 붙여넣기</h2></div>
      <div class="card">
        <p class="hint" style="margin-top:0">네이버에서 예약 알림 문자·메일이 오면 아래에 붙여넣고 <b>예약 읽기</b>를 누르세요. 날짜·시간·이름·시술을 읽어 예약으로 옮겨요. 잘못 읽으면 다음 화면에서 고칠 수 있어요.</p>
        <textarea id="nvText" class="nv-paste" placeholder="예) [네이버] 예약이 접수되었습니다.
예약일시: 2026.12.30(수) 14:00
시술: 레이어드 컷
예약자: 김민지">${e(S.nvText || '')}</textarea>
        <button class="btn main full" style="margin-top:10px" data-act="naver-parse">${icon('download')}예약 읽기</button>
        ${preview}
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>② 심사 없이: 네이버 지도에 예약 버튼 달기</h2></div>
      <div class="card">
        <ol class="nv-steps">
          <li><b>smartplace.naver.com</b> 로그인 → <b>내 업체</b></li>
          <li><b>업체정보 → 부가정보</b>로 이동</li>
          <li><b>+ URL 추가</b> → 분류에서 <b>예약</b> 고르기</li>
          <li><b>외부 예약 링크</b>에 위어스 예약 주소를 붙여넣고 저장</li>
          <li>보통 하루 안에 네이버 지도·검색에 <b>예약</b> 버튼이 생겨요</li>
        </ol>
        <p class="hint">※ 이 방법은 네이버의 '네이버 예약'과 따로 움직여요. 둘 다 켜면 예약이 두 갈래로 나뉘니 한쪽만 쓰세요. 네이버페이 결제·네이버 예약 알림은 쓸 수 없어요.</p>
        <div class="row-btn" style="margin-top:10px">
          <a class="btn line sm" href="https://smartplace.naver.com" target="_blank" rel="noopener">스마트플레이스 열기</a>
          <button class="btn line sm" data-act="online-copy">위어스 예약 주소 복사</button>
        </div>
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>③ 서버·제휴 승인 후: 자동으로 받기</h2></div>
      <div class="card">
        <p style="font-weight:700;font-size:.95rem;letter-spacing:-.02em">목표: 손님은 따로 로그인하지 않고 네이버에서 예약만 하면 위어스에 자동으로 올라오게</p>
        <p class="hint">지금은 위어스가 서버 없이 내 폰 브라우저에만 저장되는 앱이라 자동으로 받을 수 없어요. 네이버 예약 공개 API도 없어서 네이버와 제휴·심사를 거친 앱(공비서·콜라보 등)만 자동으로 받아요.</p>
        <p class="hint">서버를 붙이면 ① 외부 예약 링크로 들어온 예약 자동 반영, ② 제휴 승인 후 공식 연동으로 손님 로그인 없이 자동 수집이 가능해져요.</p>
        <div class="list" style="box-shadow:none;margin-top:10px;background:var(--soft)">
          <a class="row" href="https://developers.naver.com/openapi/cooperation" target="_blank" rel="noopener">
            <span class="ri soft">${icon('link')}</span>
            <span class="w"><b>네이버 개발자 제휴 신청</b><p>developers.naver.com/openapi/cooperation</p></span>${icon('chev', 'chev')}
          </a>
          <a class="row" href="https://navercorp.com/company/partnership" target="_blank" rel="noopener">
            <span class="ri soft">${icon('link')}</span>
            <span class="w"><b>네이버 제휴 문의</b><p>navercorp.com/company/partnership</p></span>${icon('chev', 'chev')}
          </a>
        </div>
        <p class="hint">스마트플레이스 사업주 고객센터 <b>1599-0309</b> (ARS 2번 · 평일 09:00~18:00, 점심 12~13시)</p>
      </div>

      <div class="card" style="margin-top:10px;background:var(--soft);box-shadow:none">
        <b class="tiny">아직 확인되지 않은 것</b>
        <p class="hint">알림 메일 자동으로 읽기, iCal 캘린더 내보내기, 문자 자동 수집은 아직 확인되지 않았어요. 위의 <b>붙여넣기 파싱</b>은 지금 바로 동작해요.</p>
      </div>
      ${n.lastImport ? `<p class="hint" style="text-align:center;margin-top:10px">마지막으로 옮긴 예약: ${e(n.lastImport)}</p>` : ''}
    </div>`;
  },
};
ACT['naver-toggle'] = () => { DB.naver.linked = !DB.naver.linked; save(); draw(); toast(DB.naver.linked ? '연동 표시를 켰어요' : '연동 표시를 껐어요'); };
ACT['naver-save'] = () => {
  const el = $('#nvLink');
  if (el) DB.naver.link = el.value.trim();
  save(); toast('네이버 예약 주소를 저장했어요'); draw();
};
INP['nv-text'] = el => { S.nvText = el.value; };
ACT['naver-parse'] = () => {
  const el = $('#nvText'); const text = el ? el.value : (S.nvText || '');
  S.nvText = text;
  if (!text.trim()) { toast('붙여넣을 내용이 없어요'); return; }
  const parsed = parseNaverReservation(text);
  S.naverParse = parsed || 'fail';
  draw(); toast(parsed ? '예약 내용을 읽었어요' : '예약 내용을 찾지 못했어요');
};
ACT['naver-manual'] = () => { S.naverParse = null; openBookingForm(); };
ACT['naver-import'] = () => {
  const name = ($('#nvName') || {}).value ? $('#nvName').value.trim() : '';
  const date = ($('#nvDate') || {}).value || '';
  const time = ($('#nvTime') || {}).value || '';
  const phone = ($('#nvPhone') || {}).value ? $('#nvPhone').value.trim() : '';
  const memo = ($('#nvMemo') || {}).value ? $('#nvMemo').value.trim() : '';
  if (!name) { toast('손님 이름을 넣어 주세요'); return; }
  if (!date || !time) { toast('날짜와 시간을 넣어 주세요'); return; }
  const rawText = S.nvText || (($('#nvText') || {}).value || '');
  const parsedSnap = (S.naverParse && typeof S.naverParse === 'object')
    ? Object.assign({}, S.naverParse, { name, date, time, phone, memo })
    : { name, date, time, phone, memo };
  const sel = $('#nvSvc');
  const svcId = sel ? sel.value : '';
  const svc = svcById(svcId);
  const opt = sel ? sel.selectedOptions[0] : null;
  const svcName = svc ? svc.name : (opt ? (opt.dataset.name || opt.textContent) : '시술');
  parsedSnap.service = svcName;
  let c = phone ? DB.customers.find(x => x.phone && x.phone.replace(/\D/g, '') === phone.replace(/\D/g, '')) : null;
  if (!c) c = DB.customers.find(x => x.name === name);
  if (!c) {
    c = { id: uid('c'), name, phone, channel: '네이버', memo: '', points: 0, createdAt: Date.now(), gradeManual: null, tags: tagsFromNames(svcName) };
    DB.customers.unshift(c);
  }
  const st = activeStaff()[0];
  const srvOn = typeof SRV !== 'undefined' && SRV.on();
  const newBk = {
    id: uid('b'), date, time, customerId: c.id, customerName: c.name, customerPhone: phone || c.phone || '',
    serviceId: svc ? svc.id : null, serviceName: svcName, price: svc ? svc.price : 0,
    staffId: st ? st.id : null, status: 'pending', memo, channel: '네이버', source: 'naver_paste', createdAt: Date.now(),
  };
  if (srvOn) newBk._naverPending = true;
  DB.bookings.push(newBk);
  DB.naver.lastImport = `${dayLabel(date)} ${timeLabel(time)} · ${c.name}`;
  S.naverParse = null; S.nvText = ''; S.bkDate = date;
  save(); toast('네이버 예약을 예약 목록에 옮겼어요'); draw();
  if (srvOn) SRV.recordNaverImport(newBk, rawText, parsedSnap);
};

/* ═══════════════════════════════════════════════════════════
   18. 알림톡 자동 발송
   ═══════════════════════════════════════════════════════════ */
PAGES.alimtalk = {
  title: () => '알림톡 자동 발송',
  render() {
    const a = DB.alimtalk;
    return `
    <div class="page">
      <div class="card" style="display:flex;align-items:center;gap:12px">
        <span class="ri" style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:var(--main-bg);color:var(--main)">${icon('chat')}</span>
        <div style="flex:1"><b style="font-size:.98rem">알림톡 자동 발송</b><p class="tiny muted">예약·방문·결제 안내를 자동으로 보내요</p></div>
        <button class="switch" role="switch" aria-checked="${!!a.enabled}" data-act="at-toggle" aria-label="알림톡 자동 발송"></button>
      </div>
      ${a.templates.map(t => `<div class="card" style="margin-top:10px">
        <div style="display:flex;align-items:center;gap:8px">
          <b style="flex:1;font-size:.95rem">${e(t.name)}</b>
          <button class="switch" role="switch" aria-checked="${!!t.on}" data-act="at-tpl-on" data-id="${t.id}" aria-label="${e(t.name)} 사용"></button>
        </div>
        <label class="f"><span>보내는 문구</span><textarea data-chg="at-tpl-text" data-id="${t.id}" style="min-height:96px">${e(t.text)}</textarea></label>
      </div>`).join('')}
      <p class="hint" style="margin-top:8px">사용할 수 있는 치환어: {shop} 매장 이름 · {name} 고객 이름 · {date} 예약 날짜 · {time} 예약 시간 · {service} 시술 · {amount} 결제 금액 · {point} 적립 포인트</p>
      <div class="card" style="margin-top:10px;background:var(--main-bg);box-shadow:none">
        <b class="tiny" style="color:var(--main-dark)">실제 발송 안내</b>
        <p class="hint" style="margin-top:6px">실제 알림톡 발송은 카카오 알림톡 채널(발신 프로필) 연동이 필요해요. 지금 문구는 미리 작성해 두면 연동 후 그대로 쓸 수 있어요.</p>
      </div>
      <button class="btn main full" style="margin-top:14px" data-act="at-save">저장</button>
    </div>`;
  },
};
ACT['at-toggle'] = () => { DB.alimtalk.enabled = !DB.alimtalk.enabled; save(); draw(); };
ACT['at-tpl-on'] = el => { const t = DB.alimtalk.templates.find(x => x.id === el.dataset.id); if (!t) return; t.on = !t.on; save(); draw(); };
CHG['at-tpl-text'] = el => { const t = DB.alimtalk.templates.find(x => x.id === el.dataset.id); if (!t) return; t.text = el.value; save(); };
ACT['at-save'] = () => { save(); toast('알림톡 문구를 저장했어요'); draw(); };

/* ═══════════════════════════════════════════════════════════
   19. 고객 전화 식별
   ═══════════════════════════════════════════════════════════ */
PAGES.callerid = {
  title: () => '고객 전화 식별',
  render() {
    const withPhone = DB.customers.filter(c => c.phone);
    const recent = withPhone.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 5);
    return `
    <div class="page">
      <div class="card" style="display:flex;align-items:center;gap:12px">
        <span class="ri" style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:var(--main-bg);color:var(--main)">${icon('phone')}</span>
        <div style="flex:1"><b style="font-size:.98rem">고객 전화 식별</b><p class="tiny muted">전화가 오면 누구인지 바로 알려 주는 기능</p></div>
        <button class="switch" role="switch" aria-checked="${!!DB.callerId.enabled}" data-act="cid-toggle" aria-label="고객 전화 식별"></button>
      </div>
      <div class="grid2" style="margin-top:10px">
        <div class="metric"><small>전화번호를 저장한 고객</small><b>${withPhone.length}명</b><p>전체 ${DB.customers.length}명</p></div>
        <div class="metric"><small>전화번호 없음</small><b>${DB.customers.length - withPhone.length}명</b><p>고객 상세에서 추가</p></div>
      </div>
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>등록된 전화번호</h2></div>
      ${recent.length ? `<div class="list">${recent.map(c => `<button class="row" data-act="cust-open-from-cid" data-id="${c.id}">
        ${avatar(c.name, 'sm')}
        <span class="w"><b>${e(c.name)}</b><p>${phoneFmt(c.phone)}</p></span>
        <span class="pill green">식별 가능</span>
      </button>`).join('')}</div>` : `<div class="card empty sm"><p>전화번호가 저장된 고객이 없어요.</p></div>`}
      <div class="card" style="margin-top:12px">
        <b class="tiny muted">아이폰에서는 이렇게 준비하고 있어요</b>
        <p class="hint" style="margin-top:6px">아이폰 앱은 다른 앱의 전화 수신 화면을 직접 읽을 수 없어요. 그래서 위어스는 최근 수신 번호를 고객 목록의 전화번호와 맞춰 보여 주는 방식으로 준비 중이에요. 안드로이드에서는 통화 수신 순간 고객 이름을 띄우는 기능이 지원돼요.</p>
      </div>
    </div>`;
  },
};
ACT['cid-toggle'] = () => { DB.callerId.enabled = !DB.callerId.enabled; save(); draw(); toast(DB.callerId.enabled ? '고객 전화 식별을 켰어요' : '고객 전화 식별을 껐어요'); };
ACT['cust-open-from-cid'] = el => openSub('cust', { id: el.dataset.id });

/* ═══════════════════════════════════════════════════════════
   20. 사용 가이드
   ═══════════════════════════════════════════════════════════ */
const GUIDE = [
  ['처음 시작하기', '· 첫 화면에서 선생님을 고르고 4자리 비밀번호를 누르면 내 손님 수첩이 열려요.\n· 선생님마다 고객·예약·상담 기록이 따로 저장돼 서로 섞이지 않아요.\n· 새 선생님은 [첫 화면 → 새 선생님 등록]으로 추가하면 돼요.\n· 시술 메뉴는 [더보기 → 시술 메뉴]에서 바꿀 수 있어요.'],
  ['오늘 (홈)', '· 맨 위에 오늘 날짜와 오늘 손님 수가 나와요.\n· 가장 큰 카드는 다음 손님이에요. 시술이 끝나면 [시술 완료 · 결제]를 누르세요.\n· 오늘의 줄에서 오늘 예약을 시간순으로 봐요.\n· 아래 연락할 때가 된 손님은 시술 주기(커트 6~8주, 뿌리염색 4~8주, 펌 2~4개월, 클리닉 3~4주, 남성커트 3~5주)로 자동 계산해요.'],
  ['상담톡', '· 손님별 1:1 상담 기록이에요. 사진도 넣을 수 있어요.\n· 지금은 이 기기에만 저장돼요. 손님에게는 [손님 링크·문구 복사]로 카톡·문자에 붙여 넣어 보내요.\n· 실시간으로 주고받으려면 서버 연결이 필요해요.\n· 읽지 않은 상담은 홈과 대화 탭에 숫자로 표시돼요.'],
  ['손님 카드', '· 손님을 누르면 지난 시술·배합, 전/후 사진, 알레르기, 다음 연락일을 한 화면에 봐요.\n· 사진 칸을 누르면 폰에서 사진을 바로 고를 수 있어요.\n· [지난번과 같음]을 누르면 지난 시술 내용을 복사해요.'],
  ['네이버 예약', '· [예약 → 붙여넣기]에서 네이버 예약 알림 문자·메일을 붙여넣으면 날짜·시간·이름·시술을 읽어 예약으로 옮겨요.\n· 시간이 겹치면 경고가 떠요.\n· 심사 없이 스마트플레이스에 외부 예약 링크를 달는 방법과, 서버·제휴 승인 후 자동으로 받는 방법은 [더보기 → 네이버 예약 연동]에 정리했어요.'],
  ['예약 관리', '· [예약 → + 예약]으로 고객·시술·날짜·시간·담당을 골라 예약을 만듭니다.\n· 예약을 누르면 상태를 예정 / 완료 / 취소로 바꿀 수 있고, 결제로 바로 이어집니다.'],
  ['결제', '· 오늘 손님 카드의 [시술 완료 · 결제]나 고객 카드의 [결제하기]로 들어와 시술·상품·회원권을 담아요.\n· 결제 창에서 등급 할인, 쿠폰, 포인트, 직접 할인을 적용하고 결제 수단을 고른 뒤 밀어서 결제해요.'],
  ['고객 · 등급 · 포인트', '· 고객은 이름·전화번호로 찾고 등급 칩으로 걸러 볼 수 있어요.\n· 등급은 누적 결제 금액이나 방문 횟수로 자동으로 정해지고, [더보기 → 등급 설정]에서 바꿀 수 있어요.'],
  ['쿠폰 · 회원권', '· [더보기 → 쿠폰]에서 쿠폰을 만들고 고객에게 발급하면 POS 결제 때 고를 수 있어요.\n· [더보기 → 회원권]에서 상품을 만들고 판매하면 고객에게 잔여 횟수가 생겨요.'],
  ['통계 · 세무 · 경비', '· [더보기 → 통계 분석]은 매출·예약·신규 고객 추이를 기간별로 보여 줘요.\n· [더보기 → 예측 분석]은 다음 달 예상 매출과 연락할 손님, 손님이 많은 요일·시간을 무료로 보여 줘요.'],
  ['데이터 · 백업', '· 데이터는 이 기기(브라우저)에만 저장돼요. 폰을 바꾸거나 브라우저를 지우면 사라져요.\n· [더보기 → 설정] 맨 위에서 JSON 백업을 받고 복원할 수 있어요. CSV 내보내기도 있어요.'],
];
PAGES.guide = {
  title: () => '사용 가이드',
  render() {
    return `<div class="page">
      <p class="hint" style="margin:0 2px 8px">기능별 사용법을 짧게 정리했어요. 궁금한 항목을 눌러 펼쳐 보세요.</p>
      ${GUIDE.map(([t, b], i) => `<details class="guide" ${i === 0 ? 'open' : ''}>
        <summary>${t}${icon('chev')}</summary>
        <div class="body">${e(b)}</div>
      </details>`).join('')}
      <div style="height:10px"></div>
      <button class="btn soft-blue full" data-act="open-page" data-p="feedback">불편한 점이나 바랄 기능이 있나요?</button>
    </div>`;
  },
};

/* ═══════════════════════════════════════════════════════════
   21. 버그 신고 · 건의
   ═══════════════════════════════════════════════════════════ */
PAGES.feedback = {
  title: () => '버그 신고·건의',
  render() {
    const list = DB.feedback.slice().reverse();
    const type = S.fbType || 'bug';
    return `<div class="page">
      <div class="card">
        <div class="f" style="margin-top:0"><span>어떤 내용인가요?</span>
          <div class="chips">
            <button class="chip ${type === 'bug' ? 'on' : ''}" data-act="fb-type" data-t="bug">버그 신고</button>
            <button class="chip ${type === 'idea' ? 'on' : ''}" data-act="fb-type" data-t="idea">있으면 하는 기능</button>
            <button class="chip ${type === 'etc' ? 'on' : ''}" data-act="fb-type" data-t="etc">그 외 의견</button>
          </div>
        </div>
        <label class="f"><span>내용</span><textarea id="fbText" placeholder="예) 예약을 수정했는데 홈의 오늘 예약에 바로 반영되지 않아요"></textarea></label>
        <button class="btn main full" style="margin-top:14px" data-act="fb-send">보내기</button>
        <p class="hint">보내 주신 내용은 이 기기에 보관돼요. 다음 업데이트 때 하나씩 살펴볼게요.</p>
      </div>
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>보낸 기록</h2><span class="tiny muted">${list.length}건</span></div>
      ${list.length ? `<div class="list">${list.map(x => `<div class="row">
        <span class="ri soft">${icon(x.type === 'bug' ? 'bug' : x.type === 'idea' ? 'star' : 'chat')}</span>
        <span class="w"><b>${x.type === 'bug' ? '버그 신고' : x.type === 'idea' ? '기능 제안' : '의견'} · 접수됨</b><p>${e(x.text)}</p></span>
        <span class="r">${dayShort(ymd(new Date(x.at)))}</span>
      </div>`).join('')}</div>` : `<div class="card empty sm"><p>아직 보낸 내용이 없어요.</p></div>`}
    </div>`;
  },
};
ACT['fb-type'] = el => { S.fbType = el.dataset.t; draw(); };
ACT['fb-send'] = () => {
  const text = $('#fbText').value.trim();
  if (!text) { toast('내용을 적어 주세요'); return; }
  DB.feedback.push({ id: uid('fb'), type: S.fbType || 'bug', text, at: Date.now() });
  save(); toast('접수했어요. 감사합니다!'); draw();
};

/* ═══════════════════════════════════════════════════════════
   22. 앱 리뷰 남기기
   ═══════════════════════════════════════════════════════════ */
PAGES.review = {
  title: () => '앱 리뷰 남기기',
  render() {
    const stars = S.reviewStars || 0;
    const list = DB.reviews.slice().reverse();
    return `<div class="page">
      <div class="card" style="text-align:center">
        ${chari(64, 'happy')}
        <h2 style="margin-top:8px;font-size:1.15rem;font-weight:800;letter-spacing:-.03em">위어스를 어떻게 느끼셨나요?</h2>
        <p class="tiny muted" style="margin-top:4px">한 줄 응원이 큰 힘이 돼요</p>
        <div class="stars">
          ${[1, 2, 3, 4, 5].map(n => `<button class="${stars >= n ? 'on' : ''}" data-act="rv-star" data-n="${n}" aria-label="${n}점">${icon('star')}</button>`).join('')}
        </div>
        <label class="f"><span style="text-align:left">한 줄 리뷰</span><textarea id="rvText" placeholder="편했던 점, 아쉬웠던 점을 자유롭게 적어 주세요"></textarea></label>
        <button class="btn main full" style="margin-top:14px" data-act="rv-send">리뷰 남기기</button>
      </div>
      ${list.length ? `<div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>내가 남긴 리뷰</h2><span class="tiny muted">${list.length}개</span></div>
      <div class="list">${list.map(r => `<div class="row">
        <span class="ri amber">${icon('star')}</span>
        <span class="w"><b>${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</b><p>${e(r.text || '소중한 응원 감사합니다!')}</p></span>
        <span class="r">${dayShort(ymd(new Date(r.at)))}</span>
      </div>`).join('')}</div>` : ''}
    </div>`;
  },
};
ACT['rv-star'] = el => { S.reviewStars = Number(el.dataset.n); draw(); };
ACT['rv-send'] = () => {
  if (!(S.reviewStars > 0)) { toast('별점을 먼저 눌러 주세요'); return; }
  const text = $('#rvText').value.trim();
  DB.reviews.push({ id: uid('rv'), stars: S.reviewStars, text, at: Date.now() });
  save(); S.reviewStars = 0; toast('리뷰를 남겼어요. 감사합니다!'); haptic('confirm'); draw();
};

/* ═══════════════════════════════════════════════════════════
   23. 플랜
   ═══════════════════════════════════════════════════════════ */
PAGES.plan = {
  title: () => '플랜 관리',
  render() {
    const t = todayStr();
    const planD = Math.max(0, monthsBetweenDays(t, DB.plan.trialEnd));
    const totalDays = Math.max(1, monthsBetweenDays(DB.plan.trialStart, DB.plan.trialEnd));
    const usedDays = clamp(totalDays - planD, 0, totalDays);
    const feats = [
      ['무제한 고객 · 예약 · 결제 기록', true],
      ['POS 결제 · 포인트 · 쿠폰 · 회원권', true],
      ['통계 분석 · 마케팅 분석', true],
      ['세무 · 경비 · 재고 · 직원 관리', true],
      ['데이터 내보내기 · 백업', true],
      ['AI 예측 분석 (매출 예측 · 이탈 감지 · 수요 예측)', false],
    ];
    return `<div class="page">
      <div class="card" style="background:var(--main-bg);box-shadow:none">
        <div style="display:flex;align-items:center;gap:8px">
          <b style="flex:1;font-size:1.05rem;font-weight:800">프로 플랜</b>
          <span class="pill blue">무료체험 중</span>
        </div>
        <div class="big-num" style="margin-top:8px">D-${planD}</div>
        <div class="bar"><i style="width:${clamp(Math.round((usedDays / totalDays) * 100), 4, 100)}%"></i></div>
        <div class="meta"><span>${dayLabel(DB.plan.trialStart)} 시작</span><span>${dayLabel(DB.plan.trialEnd)} 종료 예정</span></div>
      </div>
      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>프로 플랜에 들어 있는 것</h2></div>
      <div class="list">
        ${feats.map(([name, free]) => `<div class="row">
          <span class="ri ${free ? 'green' : 'amber'}">${icon(free ? 'check' : 'lock')}</span>
          <span class="w"><b>${name}</b><p>${free ? '지금 무료로 쓰고 있어요' : '유료 기능 · 프로 플랜 전용'}</p></span>
        </div>`).join('')}
      </div>
      <button class="btn main full" style="margin-top:16px" data-act="plan-upgrade">플랜 업그레이드 안내</button>
      <details class="guide" style="margin-top:12px">
        <summary>무료체험이 끝나면 어떻게 되나요?${icon('chev')}</summary>
        <div class="body">체험 기간(D-${planD})이 끝나도 지금까지 기록한 고객·예약·결제·매출 데이터는 그대로 남아요. 프로 플랜을 이어서 쓰면 모든 관리 기능과 AI 예측 분석을 계속 쓸 수 있고, 구독을 하지 않으면 결제 기록과 고객 관리 같은 기본 기능만 쓸 수 있어요.</div>
      </details>
      <details class="guide">
        <summary>결제는 어떻게 하나요?${icon('chev')}</summary>
        <div class="body">앱스토어 인앱 결제를 붙이는 작업을 하고 있어요. 지금은 업그레이드 버튼을 눌러 안내만 받아 볼 수 있고, 실제 결제는 준비가 끝나면 열려요.</div>
      </details>
    </div>`;
  },
};
ACT['plan-upgrade'] = () => {
  const planD = Math.max(0, monthsBetweenDays(todayStr(), DB.plan.trialEnd));
  openSheet('플랜 업그레이드', `
    <p class="lead">지금은 프로 플랜 무료체험 기간(D-${planD})이에요. 체험 중에는 고객·예약·결제·통계·세무·마케팅 기능을 모두 쓸 수 있어요.</p>
    <div class="finish-doc" style="margin-top:12px">
      <b>프로 플랜</b><br>
      · 무료체험 ${dayLabel(DB.plan.trialStart)} ~ ${dayLabel(DB.plan.trialEnd)}<br>
      · AI 예측 분석은 프로 플랜 유료 기능이에요.<br>
      · 앱스토어 인앱 결제 연동 준비 중이에요.
    </div>
    <div class="ft"><button class="btn main" data-act="sheet-close">알겠어요</button></div>`);
};

/* ═══════════════════════════════════════════════════════════
   24. 온라인 예약 관리
   ═══════════════════════════════════════════════════════════ */
const BOOK_BASE = 'https://jungsung-ky.github.io/weus/book.html';
function bookLink() { return `${BOOK_BASE}?shop=${encodeURIComponent(DB.online.slug || 'shop')}`; }
PAGES.online = {
  title: () => '온라인 예약 관리',
  render() {
    const o = DB.online, h = DB.hours;
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    return `<div class="page">
      <div class="card" style="display:flex;align-items:center;gap:12px">
        <span class="ri" style="width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:var(--main-bg);color:var(--main)">${icon('globe')}</span>
        <div style="flex:1"><b style="font-size:.98rem">온라인 예약 링크</b><p class="tiny muted">${o.enabled ? '켜져 있어요 · 손님이 24시간 예약해요' : '꺼져 있어요'}</p></div>
        <button class="switch" role="switch" aria-checked="${!!o.enabled}" data-act="online-toggle" aria-label="온라인 예약 링크"></button>
      </div>

      <div class="card" style="margin-top:10px">
        <b class="tiny muted">내 예약 링크</b>
        <div style="margin-top:6px;padding:11px 13px;border-radius:12px;background:var(--soft);font-size:.82rem;word-break:break-all;line-height:1.5">${e(bookLink())}</div>
        <div class="row-btn" style="margin-top:10px">
          <button class="btn soft-blue sm" data-act="online-copy">${icon('copy')}링크 복사</button>
          <button class="btn line sm" data-act="online-preview">${icon('globe')}미리보기</button>
        </div>
        <p class="hint">인스타그램 프로필이나 카카오톡에 링크를 걸어 두면 손님이 시술과 시간을 골라 예약을 남길 수 있어요.</p>
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>예약금</h2></div>
      <div class="card">
        <div class="tickrow" style="padding:0">
          <div class="w"><b>예약금 받기</b><p>노쇼를 줄이고 예약을 확정해요</p></div>
          <button class="switch" role="switch" aria-checked="${!!o.deposit}" data-act="online-deposit" aria-label="예약금 받기"></button>
        </div>
        ${o.deposit ? `<label class="f"><span>예약금 금액</span><input id="olDep" type="number" inputmode="numeric" step="1000" value="${o.depositAmount || 10000}"></label>
        <button class="btn line sm full" style="margin-top:10px" data-act="online-save-dep">예약금 저장</button>` : `<p class="hint">예약금은 아직 받지 않아요.</p>`}
      </div>

      <div class="sec-t" style="padding-left:2px;padding-right:2px"><h2>영업시간</h2></div>
      <div class="card">
        <div class="two">
          <label class="f" style="margin-top:0"><span>영업 시작</span><input id="olOpen" type="time" value="${e(h.open)}"></label>
          <label class="f" style="margin-top:0"><span>영업 종료</span><input id="olClose" type="time" value="${e(h.close)}"></label>
        </div>
        <div class="f"><span>휴무일</span>
          <div class="chips" style="margin-top:2px">
            ${days.map((d, i) => `<button class="chip ${(h.closedDays || []).includes(i) ? 'on' : ''}" data-act="online-day" data-d="${i}">${d}</button>`).join('')}
          </div>
        </div>
        <label class="f"><span>예약 안내 문구</span><textarea id="olNotice" style="min-height:70px">${e(o.notice || '')}</textarea></label>
        <button class="btn main full" style="margin-top:14px" data-act="online-save-hours">영업시간·안내 저장</button>
      </div>
      <p class="hint" style="text-align:center;margin-top:10px">예약 링크는 같은 기기에서 미리보기로 열려요. 외부 손님 공개는 서버 연결 후 열려요.</p>
    </div>`;
  },
};
ACT['online-toggle'] = () => {
  DB.online.enabled = !DB.online.enabled;
  if (DB.online.enabled) DB.checklist.online = true;
  save(); draw(); toast(DB.online.enabled ? '온라인 예약 링크를 켰어요' : '온라인 예약 링크를 껐어요');
};
ACT['online-copy'] = () => copyText(bookLink(), '예약 링크를 복사했어요');
ACT['online-deposit'] = () => { DB.online.deposit = !DB.online.deposit; save(); draw(); };
ACT['online-save-dep'] = () => {
  DB.online.depositAmount = Math.max(0, Math.round(Number($('#olDep').value) || 0));
  save(); toast('예약금을 저장했어요'); draw();
};
ACT['online-day'] = el => {
  const d = Number(el.dataset.d); const cur = DB.hours.closedDays || [];
  DB.hours.closedDays = cur.includes(d) ? cur.filter(x => x !== d) : [...cur, d];
  save(); draw();
};
ACT['online-save-hours'] = () => {
  DB.hours.open = $('#olOpen').value || '10:00'; DB.hours.close = $('#olClose').value || '20:00';
  DB.online.notice = $('#olNotice').value.trim();
  DB.checklist.hours = true;
  save(); toast('영업시간과 안내 문구를 저장했어요'); draw();
};
ACT['online-preview'] = () => {
  const o = DB.online, h = DB.hours;
  const data = {
    shop: DB.shop.name, phone: DB.shop.phone, address: DB.shop.address,
    open: h.open, close: h.close, closedDays: h.closedDays || [], notice: o.notice || '',
    deposit: !!o.deposit, depositAmount: o.depositAmount || 0, enabled: !!o.enabled,
    services: DB.services.map(s => ({ name: s.name, price: s.price, min: s.min, cat: s.cat })),
  };
  try { localStorage.setItem('weus_v5_book', JSON.stringify(data)); } catch (_) {}
  window.open(bookLink(), '_blank', 'noopener');
};

/* ═══════════════════════════════════════════════════════════
   기타 연결 동작
   ═══════════════════════════════════════════════════════════ */
ACT['open-services'] = () => openSub('services');
ACT['open-inventory'] = () => openSub('inventory');
ACT['open-passes'] = () => openSub('passes');
ACT['open-online'] = () => openSub('online');

/* 알림 · 점검용: 설정에서 햅틱 설명 */
