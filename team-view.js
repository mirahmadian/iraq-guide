'use strict';
(() => {
/* ═════════ ناظر: داشبورد مدیریتی فقط‌خواندنی (وضعیت هتل‌ها، مدیران و عوامل، عملکرد) ═════════
   ناظر فقط منطقه‌هایی را می‌بیند که مدیر سامانه برایش گذاشته؛ مدیر سامانه و سرپرست مناطق با «👁️ نمای ناظر» همه را می‌بینند. */
let app;
const V = { me: null, tab: 'dash', d: null, onBack: null, city: '', region: '', role: '', q: '' };
const TABS = [['dash', '📊 داشبورد'], ['quality', '⭐ کیفیت هتل‌ها'], ['people', '👥 مدیران و عوامل'], ['perf', '📈 عملکرد'], ['account', '🔐 حساب من']];
const tabs = () => V.onBack ? TABS.filter(t => t[0] !== 'account') : TABS;
const main = () => document.getElementById('main');
const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
const dJ = t => t ? xDT(t).slice(0, 10) : '';
const leadL = () => (V.d && V.d.leadLabel) || 'سرپرست مناطق';
const roleL = x => x.lead ? leadL() : x.role === 'region' ? 'مدیر منطقه' : 'مدیر ثابت';
const regL = r => r.city && !String(r.name).includes(r.city) ? `${r.city} · ${r.name}` : r.name;
const COOK = 'آشپز';

window.startViewer = (me, opts = {}) => {
  app = document.getElementById('app'); V.me = me; V.onBack = opts.onBack || null; V.tab = 'dash'; V.d = null;
  app.innerHTML = `<header class="top"><div class="in"><div class="brand">${V.onBack ? '<button class="btn small ghost" id="v-back">→ بازگشت</button>' : ''}<div><h1>داشبورد مدیریتی · پایش خدمات هتل‌ها</h1><p>${esc(me.name)}${V.onBack ? ' · پیش‌نمایش نمای ناظر' : ' · ناظر'}</p></div>${V.onBack ? '' : '<button class="btn small ghost" data-logout title="خروج از این حساب">🚪 خروج</button>'}</div>
    <nav class="tabs" role="tablist">${tabs().map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="false">${l}</button>`).join('')}</nav></div></header><main class="wrap" id="main"></main>`;
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go(b.dataset.tab));
  const bk = app.querySelector('#v-back'); if (bk) bk.onclick = () => V.onBack();
  go('dash');
};
async function go(tab) {
  V.tab = tab;
  app.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  if (tab === 'account') return renderAccount(main(), V.me, () => go('dash'));
  if (!V.d) {
    main().innerHTML = '<div class="empty"><span class="spin"></span>در حال بارگذاری…</div>';
    try { V.d = await api('/api/view/dash'); } catch (e) { main().innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    if (V.tab !== tab) return;
  }
  ({ dash: renderDash, quality: renderQ, people: renderPeople, perf: renderPerf })[tab]();
}

/* فیلتر شهر و منطقه (بالای همه‌ی تب‌ها، جز کیفیت) */
const inReg = id => (!V.region || +V.region === id) && (!V.city || (V.d.regions.find(r => r.id === id) || {}).city === V.city);
function filterBar(extra = '') {
  const R = V.d.regions, cities = [...new Set(R.map(r => r.city || ''))];
  return `<div class="filters noprint" style="margin-bottom:4px">
    ${cities.length > 1 ? `<select class="sel" id="v-city" aria-label="شهر"><option value="">همه‌ی شهرها</option>${cities.map(c => `<option ${V.city === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>` : ''}
    ${R.length > 1 ? `<select class="sel" id="v-reg" aria-label="منطقه"><option value="">همه‌ی مناطق</option>${R.filter(r => !V.city || r.city === V.city).map(r => `<option value="${r.id}" ${+V.region === r.id ? 'selected' : ''}>${esc(regL(r))}</option>`).join('')}</select>` : ''}
    ${extra}
    <span style="flex:1"></span>
    <button class="btn small xl" id="v-xlsx" title="همه‌ی جدول‌های داشبورد (با فیلتر فعلی) در یک فایل">${XL} خروجی اکسل</button>
    <button class="btn small ghost" id="v-print" title="چاپ یا ذخیره‌ی همین صفحه به‌صورت PDF">🖨️ چاپ / PDF</button>
    <button class="btn small ghost" id="v-re" title="گرفتن آخرین داده‌ها">↻</button></div>`;
}
function wireBar(m, again) {
  const c = m.querySelector('#v-city'); if (c) c.onchange = () => { V.city = c.value; V.region = ''; again(); };
  const r = m.querySelector('#v-reg'); if (r) r.onchange = () => { V.region = r.value; again(); };
  m.querySelector('#v-print').onclick = () => window.print();
  m.querySelector('#v-re').onclick = () => { V.d = null; go(V.tab); };
  const xb = m.querySelector('#v-xlsx'); xb.onclick = async () => { xb.disabled = true; try { await saveViewBook(); } catch (e) { toast('ساختن فایل اکسل ممکن نشد: ' + e.message, true); } xb.disabled = false; };
}
const scopeNote = () => V.d.me.all ? 'همه‌ی مناطق' : `${fa(V.d.regions.length)} منطقه: ${V.d.regions.map(regL).join('، ')}`;

/* ═════════ داشبورد ═════════ */
function renderDash() {
  const d = V.d, m = main(), R = d.regions.filter(r => inReg(r.id));
  const P = d.people.filter(x => inReg(x.region_id)), S = d.staff.filter(x => inReg(x.region_id));
  const fms = P.filter(x => x.role === 'fm'), mgrs = P.filter(x => x.role === 'region' || x.lead);
  const sum = k => R.reduce((s, r) => s + (r[k] || 0), 0);
  const asg = P.reduce((s, x) => s + x.assigned, 0), rep = P.reduce((s, x) => s + x.reported, 0);
  const rids = new Set(R.map(r => r.id)), H = d.quality.hotels.filter(h => rids.has(+String(h.key).split('|')[0]));
  const scored = H.filter(h => h.score != null), avgQ = scored.length ? scored.reduce((s, h) => s + h.score, 0) / scored.length : null;
  const cooks = S.filter(x => x.role === COOK).length;
  const kpi = (v, k, extra = '') => `<div class="kpi"><span class="v num">${v}</span><span class="k">${k}</span>${extra}</div>`;
  const bar = p => `<span class="bar"><i style="width:${p}%"></i></span>`;
  const rows = R.map(r => {
    const rp = P.filter(x => x.region_id === r.id), a = rp.reduce((s, x) => s + x.assigned, 0), b = rp.reduce((s, x) => s + x.reported, 0);
    const mg = rp.filter(x => (x.role === 'region' || x.lead) && x.active).map(x => esc(x.name)).join('، ') || '<span class="pill warn">ندارد</span>';
    const st = d.staff.filter(x => x.region_id === r.id);
    return `<tr><td>${esc(r.city || '')}</td><td><b>${esc(r.name)}</b>${r.week ? `<div class="dim">${esc(r.week.title)}</div>` : ''}</td><td>${mg}</td>
      <td class="num">${fa(r.hotelsNow)} <span class="dim">از ${fa(r.hotels)}</span></td><td class="num">${fa(r.pilgrimsNow)}</td>
      <td class="num">${fa(rp.filter(x => x.role === 'fm' && x.active).length)}</td><td class="num">${fa(st.filter(x => x.role === COOK).length)}</td><td class="num">${fa(st.filter(x => x.role !== COOK).length)}</td>
      <td>${a ? `<span class="pill ${pct(b, a) >= 80 ? 'ok' : pct(b, a) >= 50 ? 'warn' : 'bad'}">${fa(pct(b, a))}٪</span> <span class="dim">${fa(b)} از ${fa(a)}</span>` : '<span class="dim">—</span>'}</td>
      <td class="num">${r.open ? `<span class="pill bad">${fa(r.open)}</span>` : '<span class="pill ok">۰</span>'}</td>
      <td>${fa(r.daily.days)} از ۷ روز${r.daily.major ? ` <span class="pill bad" title="مشکل جدی">❌ ${fa(r.daily.major)}</span>` : ''}${r.daily.minor ? ` <span class="pill warn" title="مشکل جزئی">⚠️ ${fa(r.daily.minor)}</span>` : ''}</td></tr>`;
  }).join('');
  const worst = scored.filter(h => h.n >= LOW_H).sort((a, b) => a.score - b.score).slice(0, 5), best = scored.filter(h => h.n >= LOW_H).sort((a, b) => b.score - a.score).slice(0, 5);
  const hList = L => L.length ? `<ol class="v-rank">${L.map(h => `<li><span>${esc(h.name)} <span class="dim">${esc(h.region || '')}</span></span><b class="num">${qN(h.score)}</b></li>`).join('')}</ol>` : '<p class="dim">هنوز گزارش کافی نیست.</p>';
  m.innerHTML = `${filterBar()}
    <p class="hint" style="margin:0">محدوده‌ی دید: ${esc(scopeNote())} · داده‌ها از آخرین اکسل هفتگی هر منطقه و گزارش‌های ثبت‌شده؛ «حاضر» یعنی امروز (${esc(faS(d.today))}) بین تاریخ ورود و خروج.</p>
    <div class="kpis k6">
      ${kpi(fa(R.length), 'منطقه')}${kpi(fa(sum('hotelsNow')), 'هتل دارای زائر حاضر')}${kpi(fa(sum('pilgrimsNow')), 'زائر حاضر')}
      ${kpi(fa(mgrs.filter(x => x.active).length), 'مدیر منطقه')}${kpi(fa(fms.filter(x => x.active).length), 'مدیر ثابت فعال')}${kpi(fa(cooks), 'آشپز در مأموریت')}</div>
    <div class="kpis k6">
      ${kpi(avgQ == null ? '—' : qN(avgQ), 'میانگین نمره‌ی کیفیت هتل‌ها')}${kpi(`${fa(pct(rep, asg))}٪`, `گزارش‌های هفته‌ی آخر (${fa(rep)} از ${fa(asg)})`, bar(pct(rep, asg)))}
      ${kpi(fa(sum('open')), 'نقص رفع‌نشده')}${kpi(fa(S.length - cooks), 'سایر عوامل در مأموریت')}${kpi(fa(sum('caravans')), 'کاروان در اکسل هفته')}${kpi(fa(H.length), 'هتل در اکسل هفته')}</div>
    <div class="card"><div class="card-h"><h2>🗺️ وضعیت مناطق</h2></div><div class="tbl-wrap"><table><thead><tr><th>شهر</th><th>منطقه</th><th>مدیر منطقه</th><th>هتل حاضر</th><th>زائر حاضر</th><th>مدیر ثابت</th><th>آشپز</th><th>سایر عوامل</th><th>گزارش هفته</th><th>نقص باز</th><th>گزارش روزانه</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="11" class="empty">منطقه‌ای نیست.</td></tr>'}</tbody></table></div></div>
    <div class="v-grid">
      <div class="card"><div class="card-h"><h2>🔧 نواقص هفته‌ی آخر به تفکیک موضوع</h2></div>${defChart()}</div>
      <div class="card"><div class="card-h"><h2>📅 گزارش‌های ۸ هفته‌ی اخیر</h2></div>${colChart(d.trend.map(x => x.reports), 'گزارش')}
        <h3 class="v-h3">نقص‌های ثبت‌شده در همین هفته‌ها</h3>${colChart(d.trend.map(x => x.defects), 'نقص')}</div>
      <div class="card"><div class="card-h"><h2>⚠️ کم‌امتیازترین هتل‌ها</h2></div>${hList(worst)}</div>
      <div class="card"><div class="card-h"><h2>🏆 بهترین هتل‌ها</h2></div>${hList(best)}</div></div>`;
  wireBar(m, renderDash);
}
/* نمودار میله‌ای افقی تک‌رنگ: نقص به تفکیک موضوع (همه‌ی مناطق محدوده؛ فیلتر منطقه روی این نمودار اثر ندارد) */
function defChart() {
  const L = V.d.defSec; if (!L.length) return '<p class="dim">در هفته‌ی آخر نقصی ثبت نشده است.</p>';
  const mx = Math.max(...L.map(x => x.n));
  return `<div class="v-bars" role="img" aria-label="نواقص به تفکیک موضوع">${L.map(x => `<div class="v-bar" title="${esc(x.section || 'بدون موضوع')}: ${fa(x.n)} نقص، ${fa(x.fixed || 0)} رفع شده">
    <span class="v-bl">${esc(x.section || 'بدون موضوع')}</span><span class="v-bt"><i style="width:${Math.max(2, x.n * 100 / mx)}%"></i></span><span class="v-bv num">${fa(x.n)} <span class="dim">(${fa(pct(x.fixed || 0, x.n))}٪ رفع)</span></span></div>`).join('')}</div>
    ${V.region || V.city ? '<p class="hint">این نمودار همه‌ی مناطقِ محدوده را نشان می‌دهد.</p>' : ''}`;
}
/* نمودار ستونی تک‌رنگ هفته‌به‌هفته (هر ستون یک هفته؛ قدیمی ← جدید) */
function colChart(vals, unit) {
  const mx = Math.max(1, ...vals), T = V.d.trend;
  return `<div class="v-cols" role="img" aria-label="${unit} در ۸ هفته‌ی اخیر">${vals.map((v, i) => `<div class="v-col" title="هفته‌ی ${dJ(T[i].from)} تا ${dJ(T[i].from + 6 * 864e5)}: ${fa(v)} ${unit}">
    <span class="v-cv num">${v ? fa(v) : ''}</span><span class="v-ct"><i style="height:${v ? Math.max(3, v * 100 / mx) : 0}%"></i></span><span class="v-cl">${i === 7 ? 'این هفته' : fa(7 - i) + ' هفته پیش'}</span></div>`).join('')}</div>`;
}

/* ═════════ کیفیت هتل‌ها (همان جدول مدیران؛ فقط دیدن) ═════════ */
function renderQ() {
  const m = main(); m.innerHTML = filterBar() + '<div id="v-q"></div>'; wireBar(m, renderQ);
  const ids = new Set(V.d.regions.filter(r => inReg(r.id)).map(r => r.id)), Q = V.d.quality;
  const hotels = Q.hotels.filter(h => ids.has(+String(h.key).split('|')[0]));
  renderQuality(m.querySelector('#v-q'), { ...Q, hotels }, { showRegion: true });
}

/* ═════════ مدیران و عوامل ═════════ */
function renderPeople() {
  const d = V.d, m = main(), q = V.q.trim(), R = id => d.regions.find(r => r.id === id) || {};
  const match = s => !q || String(s).includes(q);
  const P = d.people.filter(x => inReg(x.region_id) && match(x.name));
  const st = x => x.active ? (x.last_login ? '<span class="pill ok">فعال</span>' : '<span class="pill warn">هنوز وارد نشده</span>') : '<span class="pill bad">غیرفعال</span>';
  const mgrs = P.filter(x => x.role === 'region' || x.lead), fms = P.filter(x => x.role === 'fm');
  const roles = [...new Set(d.staff.map(x => x.role))];
  const S = d.staff.filter(x => inReg(x.region_id) && (!V.role || x.role === V.role) && match(x.first + ' ' + x.last));
  m.innerHTML = filterBar(`<input class="sel" id="v-q" placeholder="جستجوی نام" value="${esc(V.q)}" style="max-width:180px">`) + `
    <div class="card"><div class="card-h"><h2>👔 مدیران منطقه (${fa(mgrs.length)})</h2></div><div class="tbl-wrap"><table><thead><tr><th>نام</th><th>نقش</th><th>منطقه</th><th>کد ملی</th><th>وضعیت</th><th>آخرین ورود</th><th>ارزشیابی</th></tr></thead><tbody>
      ${mgrs.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${esc(roleL(x))}</td><td>${esc(regL(R(x.region_id)))}</td><td class="num">${faS(x.nid)}</td><td>${st(x)}</td><td class="dim">${x.last_login ? fmtTs(x.last_login) : '—'}</td><td>${scoreTag(x.eval)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">کسی نیست.</td></tr>'}</tbody></table></div></div>
    <div class="card"><div class="card-h"><h2>🏨 مدیران ثابت (${fa(fms.length)})</h2></div><div class="tbl-wrap"><table><thead><tr><th>نام</th><th>منطقه</th><th>کد ملی</th><th>هتل‌های هفته‌ی آخر</th><th>وضعیت</th><th>آخرین ورود</th></tr></thead><tbody>
      ${fms.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${esc(regL(R(x.region_id)))}</td><td class="num">${faS(x.nid)}</td><td>${x.hotels ? esc(String(x.hotels).split(',').join('، ')) : '<span class="dim">—</span>'}</td><td>${st(x)}</td><td class="dim">${x.last_login ? fmtTs(x.last_login) : '—'}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">کسی نیست.</td></tr>'}</tbody></table></div></div>
    <div class="card"><div class="card-h"><h2>👷 آشپزها و عوامل در مأموریت (${fa(S.length)})</h2>
      <select class="sel noprint" id="v-role" aria-label="نقش"><option value="">همه‌ی نقش‌ها</option>${roles.map(r => `<option ${V.role === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></div>
      <div class="tbl-wrap"><table><thead><tr><th>نام</th><th>نقش</th><th>منطقه</th><th>هتل</th><th>کد ملی</th><th>آغاز</th><th>پایان</th><th>ارزشیابی</th></tr></thead><tbody>
      ${S.map(x => `<tr><td><b>${esc(x.first + ' ' + x.last)}</b></td><td>${esc(x.role)}</td><td>${esc(regL(R(x.region_id)))}</td><td>${esc(x.hotel || '—')}</td><td class="num">${faS(x.nid)}</td><td class="num">${faS(x.d_start)}</td><td class="num">${faS(x.d_end)}</td><td>${scoreTag(x.eval)}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">کسی نیست.</td></tr>'}</tbody></table></div></div>`;
  wireBar(m, renderPeople);
  const qi = m.querySelector('#v-q'); qi.oninput = () => { V.q = qi.value; const at = qi.selectionStart; renderPeople(); const i = main().querySelector('#v-q'); i.focus(); i.setSelectionRange(at, at); };
  m.querySelector('#v-role').onchange = e => { V.role = e.target.value; renderPeople(); };
}

/* ═════════ عملکرد ═════════ */
function renderPerf() {
  const d = V.d, m = main(), R = id => d.regions.find(r => r.id === id) || {};
  const fms = d.people.filter(x => x.role === 'fm' && x.active && inReg(x.region_id)).sort((a, b) => (a.assigned ? a.reported / a.assigned : 2) - (b.assigned ? b.reported / b.assigned : 2) || b.assigned - a.assigned);
  const mgrs = d.people.filter(x => (x.role === 'region' || x.lead) && x.active && inReg(x.region_id));
  const cooks = d.staff.filter(x => x.role === COOK && inReg(x.region_id)).sort((a, b) => (a.eval ?? 101) - (b.eval ?? 101));
  const rate = x => x.assigned ? `<span class="pill ${pct(x.reported, x.assigned) >= 80 ? 'ok' : pct(x.reported, x.assigned) >= 50 ? 'warn' : 'bad'}">${fa(pct(x.reported, x.assigned))}٪</span> <span class="dim">${fa(x.reported)} از ${fa(x.assigned)}</span>` : '<span class="dim">ورودی ندارد</span>';
  m.innerHTML = filterBar() + `
    <div class="card"><div class="card-h"><h2>🏨 مدیران ثابت: گزارش‌دهی هفته‌ی آخر</h2></div>
      <p class="hint">«گزارش هفته» = ورودی‌های اکسل هفته‌ی آخر که مدیر ثابت گزارششان را ثبت کرده؛ کم‌کارترها بالای جدول‌اند.</p>
      <div class="tbl-wrap"><table><thead><tr><th>نام</th><th>منطقه</th><th>گزارش هفته</th><th>نقص گزارش‌شده</th><th>کل گزارش‌ها</th><th>آخرین گزارش</th><th>آخرین ورود</th></tr></thead><tbody>
      ${fms.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${esc(regL(R(x.region_id)))}</td><td>${rate(x)}</td><td class="num">${fa(x.defects)}</td><td class="num">${fa(x.reports_all)}</td><td class="dim">${x.last_report ? fmtTs(x.last_report) : '—'}</td><td class="dim">${x.last_login ? fmtTs(x.last_login) : '—'}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">کسی نیست.</td></tr>'}</tbody></table></div></div>
    <div class="card"><div class="card-h"><h2>👔 مدیران منطقه</h2></div>
      <p class="hint">گزارش روزانه = چند روز از ۷ روز اخیر گزارش حوزه‌ها ثبت شده؛ ارزشیابی = آخرین نمره‌ی پایان دوره (از ۱۰۰).</p>
      <div class="tbl-wrap"><table><thead><tr><th>نام</th><th>منطقه</th><th>گزارش روزانه</th><th>گزارش‌دهی مدیران ثابت منطقه</th><th>نقص باز منطقه</th><th>ارزشیابی</th><th>آخرین ورود</th></tr></thead><tbody>
      ${mgrs.map(x => { const r = R(x.region_id), rp = d.people.filter(y => y.region_id === x.region_id), a = rp.reduce((s, y) => s + y.assigned, 0), b = rp.reduce((s, y) => s + y.reported, 0);
        return `<tr><td><b>${esc(x.name)}</b></td><td>${esc(regL(r))}</td><td>${r.daily ? `${fa(r.daily.days)} از ۷` : '—'}</td><td>${rate({ assigned: a, reported: b })}</td><td class="num">${fa(r.open || 0)}</td><td>${scoreTag(x.eval)}</td><td class="dim">${x.last_login ? fmtTs(x.last_login) : '—'}</td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">کسی نیست.</td></tr>'}</tbody></table></div></div>
    <div class="card"><div class="card-h"><h2>🍲 آشپزها: ارزشیابی</h2></div>
      <p class="hint">آخرین ارزشیابی مدیر منطقه (از ۱۰۰)؛ کم‌امتیازترها بالا، بدون ارزشیابی در پایین.</p>
      <div class="tbl-wrap"><table><thead><tr><th>نام</th><th>منطقه</th><th>هتل</th><th>پایان مأموریت</th><th>ارزشیابی</th></tr></thead><tbody>
      ${cooks.map(x => `<tr><td><b>${esc(x.first + ' ' + x.last)}</b></td><td>${esc(regL(R(x.region_id)))}</td><td>${esc(x.hotel || '—')}</td><td class="num">${faS(x.d_end)}</td><td>${scoreTag(x.eval)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">آشپزی در مأموریت نیست.</td></tr>'}</tbody></table></div></div>`;
  wireBar(m, renderPerf);
}

/* ═════════ خروجی اکسل همه‌ی جدول‌ها (با فیلتر شهر و منطقه) ═════════ */
async function saveViewBook() {
  const d = V.d, now = xDT(Date.now()), R = id => d.regions.find(r => r.id === id) || {};
  const regs = d.regions.filter(r => inReg(r.id)), P = d.people.filter(x => inReg(x.region_id)), S = d.staff.filter(x => inReg(x.region_id));
  const rids = new Set(regs.map(r => r.id)), H = d.quality.hotels.filter(h => rids.has(+String(h.key).split('|')[0]));
  const st = x => !x.active ? 'غیرفعال' : x.last_login ? 'فعال' : 'هنوز وارد نشده';
  await saveBook(`داشبورد-مدیریتی-${now.slice(0, 10).replace(/\//g, '-')}.xlsx`, [
    { name: 'مناطق', title: `وضعیت مناطق · ${now}`, head: ['شهر', 'منطقه', 'هفته', 'مدیر منطقه', 'هتل حاضر', 'هتل در اکسل', 'زائر حاضر', 'کاروان', 'مدیر ثابت فعال', 'آشپز', 'سایر عوامل', 'گزارش ثبت‌شده', 'ورودی هفته', 'نقص باز', 'روزهای گزارش روزانه (از ۷)'],
      widths: [10, 22, 22, 24, 9, 9, 9, 8, 10, 8, 9, 10, 9, 8, 12],
      rows: regs.map(r => { const rp = P.filter(x => x.region_id === r.id); return [r.city || '', r.name, r.week ? r.week.title : '', rp.filter(x => (x.role === 'region' || x.lead) && x.active).map(x => x.name).join('، '), r.hotelsNow, r.hotels, r.pilgrimsNow, r.caravans,
        rp.filter(x => x.role === 'fm' && x.active).length, S.filter(x => x.region_id === r.id && x.role === COOK).length, S.filter(x => x.region_id === r.id && x.role !== COOK).length,
        rp.reduce((s, x) => s + x.reported, 0), rp.reduce((s, x) => s + x.assigned, 0), r.open, r.daily.days]; }) },
    { name: 'مدیران', title: `مدیران منطقه و مدیران ثابت · ${now}`, head: ['شهر', 'منطقه', 'نام', 'نقش', 'کد ملی', 'وضعیت', 'هتل‌های هفته‌ی آخر', 'ورودی هفته', 'گزارش ثبت‌شده', 'نقص گزارش‌شده', 'کل گزارش‌ها', 'آخرین گزارش', 'آخرین ورود', 'ارزشیابی'],
      widths: [10, 22, 24, 14, 13, 13, 36, 9, 10, 10, 9, 17, 17, 9], text: [4],
      rows: P.map(x => [R(x.region_id).city || '', R(x.region_id).name || '', x.name, roleL(x), x.nid, st(x), String(x.hotels || '').split(',').join('، '), x.assigned, x.reported, x.defects, x.reports_all, xDT(x.last_report), xDT(x.last_login), x.eval ?? '']) },
    { name: 'عوامل', title: `آشپزها و عوامل در مأموریت · ${now}`, head: ['شهر', 'منطقه', 'نام', 'نام خانوادگی', 'نقش', 'کد ملی', 'هتل', 'آغاز', 'پایان', 'ارزشیابی'],
      widths: [10, 22, 14, 18, 14, 13, 24, 11, 11, 9], text: [5],
      rows: S.map(x => [R(x.region_id).city || '', R(x.region_id).name || '', x.first, x.last, x.role, x.nid, x.hotel || '', x.d_start, x.d_end, x.eval ?? '']) },
    { name: 'کیفیت هتل‌ها', title: `کیفیت هتل‌ها (آخرین هفته‌ی هر منطقه، از ۱۰۰) · ${now}`, head: ['منطقه', 'هتل', 'نمره', 'تعداد گزارش', 'زائر', 'نقص', 'رفع شده', 'شرکت‌های سیاحه'],
      widths: [22, 28, 8, 10, 8, 7, 8, 40],
      rows: [...H].sort((a, b) => (a.score ?? 999) - (b.score ?? 999)).map(h => [h.region || '', h.name, h.score ?? '', h.n, h.pilgrims, h.defects, h.fixed, (h.companies || []).join('، ')]) },
    { name: 'نواقص به تفکیک موضوع', title: `نواقص هفته‌ی آخر به تفکیک موضوع (همه‌ی مناطق محدوده) · ${now}`, head: ['موضوع', 'تعداد نقص', 'رفع شده'], widths: [30, 10, 10],
      rows: d.defSec.map(x => [x.section || 'بدون موضوع', x.n, x.fixed || 0]) }
  ]);
}
})();
