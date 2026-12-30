'use strict';
/* 📋 شناسنامه هتل (سرور: worker/team-api/profile.js) */
(() => {
const YN = ['دارد', 'ندارد'], Q = ['عالی', 'خوب', 'متوسط', 'ضعیف'];
/* [کلید، عنوان، نوع: t متن | n عدد | فهرست = یک انتخاب | {m: فهرست} = چند انتخاب] */
const SECTIONS = [
  ['موجر و مجری', [['owner', 'موجر / مستثمر', 't'], ['owner_mobile', 'تلفن همراه موجر', 't'], ['owner_phone', 'تلفن ثابت', 't'], ['capacity', 'تصنیف / تصریح (نفر)', 'n'], ['rooms', 'تعداد اتاق', 'n'], ['address_ar', 'آدرس عربی', 't'], ['company', 'شرکت مجری اجاره‌کننده', 't'], ['company_phone', 'تلفن شرکت', 't'], ['dorchin', 'تهیه‌کننده دورچین', 't'], ['dorchin_phone', 'تلفن تهیه‌کننده', 't'], ['note_owner', 'توضیحات', 't']]],
  ['ساختمان', [['built', 'سال ساخت', 'n'], ['first_rent', 'اولین سال اجاره', 'n'], ['facade', 'نمای بیرونی', { m: ['سیمان', 'شیشه', 'سنگ', 'ترکیبی', 'کامپوزیت'] }], ['floors', 'تعداد طبقات', 'n'], ['floors_desc', 'شرح کامل طبقات', 't'], ['distance', 'فاصله تا حرم (متر)', 'n'], ['access', 'دسترسی اطراف هتل', { m: ['خودرو', 'اتوبوس', 'خودروی خدماتی', 'در خیابان اصلی', 'در کوچه', 'دسترسی مناسب'] }], ['note_build', 'توضیحات', 't']]],
  ['تأسیسات', [['power', 'برق اضطراری', YN], ['power_count', 'تعداد ژنراتور / یو‌پی‌اس', 'n'], ['power_kva', 'توان', 't'], ['water', 'آبرسانی (مخازن، پمپ و…)', 't'], ['elev_count', 'تعداد آسانسور زائر', 'n'], ['elev_maker', 'شرکت سازنده آسانسور', 't'], ['elev_cap', 'ظرفیت آسانسور (کیلو / نفر)', 't'], ['elev_state', 'نور و دکور آسانسور', Q], ['elev_cargo', 'آسانسور بار', YN], ['elev_cargo_floor', 'آسانسور بار تا طبقه', 't'], ['tanks', 'تعداد مخازن آب', 'n'], ['tanks_vol', 'حجم کل مخازن آب', 't'], ['gasoil', 'تعداد مخازن گازوئیل', 'n'], ['boiler', 'بویلر', ['گازی', 'برقی']], ['roof_tanks', 'منابع آب پشت‌بام (تعداد)', 'n'], ['roof_vol', 'حجم منابع پشت‌بام', 't'], ['roof_material', 'جنس منبع آب', 't']]],
  ['ایمنی و راهرو', [['cctv', 'دوربین مداربسته', { m: ['لابی', 'راهرو طبقات', 'رستوران', 'آشپزخانه'] }], ['fire', 'اعلام و اطفاء حریق', YN], ['stairs', 'پله اضطراری', YN], ['rail', 'نرده و محافظ راه‌پله', YN], ['extinguisher', 'کپسول آتش‌نشانی', { m: ['لابی', 'طبقات', 'رستوران'] }], ['hall_light', 'نور راهرو', { m: ['طبیعی', 'مصنوعی'] }], ['hall_wall', 'دیوارپوش', { m: ['کاغذ دیواری', 'رنگ', 'سنگ', 'کاشی'] }], ['hall_air', 'تهویه راهرو', { m: ['کولر', 'هواساز'] }], ['hall_floor', 'کفپوش', { m: ['سنگ', 'موکت', 'پارکت', 'سرامیک'] }], ['hall_width', 'عرض راهرو', 't'], ['note_safety', 'توضیحات', 't']]],
  ['اتاق‌ها', [['room2', 'اتاق دو تخته', 'n'], ['room3', 'اتاق سه تخته', 'n'], ['room4', 'اتاق چهار تخته و بیشتر', 'n'], ['lock', 'قفل اتاق', ['کارت', 'کلید', 'کارت و کلید', 'اینترنتی']], ['room_state', 'کیفیت اتاق', Q], ['wc_state', 'کیفیت سرویس بهداشتی', Q], ['wc_west', 'توالت فرنگی', YN], ['wc_east', 'توالت عربی', YN], ['hvac', 'سرمایش و گرمایش', { m: ['مرکزی', 'اسپیلت', 'کولرگازی پنجره‌ای'] }], ['safe', 'گاوصندوق', YN], ['note_room', 'توضیحات', 't']]],
  ['ورودی و لابی', [['ramp', 'رمپ ویلچر', YN], ['heater', 'هیتر ورودی', YN], ['lobby_fit', 'تناسب لابی با ظرفیت هتل', YN], ['lobby_wc', 'سرویس بهداشتی لابی', YN], ['air_curtain', 'پرده هوا', YN], ['shop', 'مغازه در لابی', YN], ['wheelchair', 'ویلچر', YN], ['lobby_area', 'مساحت لابی (متر)', 'n'], ['lobby_parts', 'متراژ دو قسمت لابی', 't']]],
  ['غذاخوری', [['dining_count', 'تعداد سالن', 'n'], ['dining_layout', 'وضعیت سالن', ['یک طبقه پیوسته', 'یک طبقه چند بخش', 'دو طبقه']], ['chairs', 'صندلی در هر سالن', 't'], ['chairs_pct', 'نسبت صندلی به زائر (درصد)', 'n'], ['chairs_extra', 'صندلی قابل افزایش', 't'], ['table_state', 'کیفیت میز و صندلی', Q], ['equip_state', 'کیفیت تجهیزات', Q], ['dining_air', 'تهویه', { m: ['هواکش', 'کولر', 'اسپیلت'] }], ['dining_wc', 'سرویس بهداشتی مستقل', YN], ['dining_more', 'طبقه‌ی قابل تبدیل به غذاخوری', YN], ['note_dining', 'توضیحات', 't']]],
  ['نمازخانه', [['pray', 'نمازخانه', YN], ['pray_area', 'متراژ / ابعاد', 't'], ['pray_air', 'تهویه', 't'], ['pray_floors', 'تعداد طبقات / بخش‌ها', 't'], ['pray_cap', 'ظرفیت', 'n'], ['pray_height', 'ارتفاع سقف (سانتی‌متر)', 'n'], ['pray_events', 'قابل استفاده برای مراسم', YN], ['pray_separate', 'در یک طبقه و مجزا', ['بله', 'خیر']], ['pray_shared', 'استفاده‌ی دیگر از آن طبقه (اداری و…)', ['بله', 'خیر']], ['pray_av', 'امکانات', { m: ['سیستم صوت', 'ویدئو پروژکتور'] }]]],
  ['آشپزخانه و انبار', [['kitchen', 'محل طبخ غذا', YN], ['serving', 'امکانات کشیدن و توزیع', YN], ['salad', 'دستگاه سالادزنی', YN], ['sink', 'ظرفشویی مجزا', YN], ['dishwasher', 'دستگاه ظرفشویی', YN], ['store_count', 'تعداد انبار', 'n'], ['store_vol', 'متراژ انبار', 't'], ['store_place', 'محل انبار', 't'], ['store_state', 'کیفیت انبار', Q], ['cold_count', 'تعداد سردخانه', 'n'], ['cold_vol', 'متراژ سردخانه', 't'], ['cold_place', 'محل سردخانه', 't'], ['cold_state', 'کیفیت سردخانه', Q], ['laundry', 'لاندری', YN], ['laundry_guest', 'شستشوی لباس زائر', YN], ['note_kitchen', 'توضیحات', 't']]]
];
const FIELDS = SECTIONS.flatMap(s => s[1]);
const REQUIRED = FIELDS.filter(f => !f[0].startsWith('note_'));
const filled = v => Array.isArray(v) ? v.length > 0 : !!String(v ?? '').trim();
const percent = d => Math.round(REQUIRED.filter(f => filled(d[f[0]])).length * 100 / REQUIRED.length);
const missing = d => REQUIRED.filter(f => !filled(d[f[0]]));
/* «مانده‌ها» به تفکیک بخش */
const missingHtml = d => {
  const rows = SECTIONS.map(s => [s[0], s[1].filter(f => !f[0].startsWith('note_') && !filled(d[f[0]]))]).filter(r => r[1].length);
  return rows.length ? `<details class="hp-miss"><summary>❗ ${fa(missing(d).length)} مورد تکمیل نشده — برای دیدن بزنید</summary>${rows.map(r => `<p><b>${r[0]} (${fa(r[1].length)}):</b> ${r[1].map(f => f[1]).join('، ')}</p>`).join('')}</details>` : '<p>✅ همه‌ی موارد تکمیل شده است.</p>';
};
const STATUS = { new: '⚪ شروع نشده', draft: '✏️ در حال تکمیل', submitted: '⏳ در انتظار تأیید', returned: '↩️ برگشت داده شده', approved: '✅ تأیید شده' };

let box, D, H, timer, sending = null, direct = false;
/* تغییرهای ارسال‌نشده روی گوشی می‌مانند تا با قطع اینترنت از بین نرود */
const pKey = () => `hp:${D.me}:${H.region_id}:${H.hotel}`;
const pending = () => { try { return JSON.parse(localStorage.getItem(pKey())) || {}; } catch (e) { return {}; } };
const setPending = (x, k = pKey()) => { try { Object.keys(x).length ? localStorage.setItem(k, JSON.stringify(x)) : localStorage.removeItem(k); } catch (e) {} };
let mem = {};
function change(k, v) { H.data[k] = v; mem[k] = v; setPending(mem); state('در حال ذخیره…'); clearTimeout(timer); timer = setTimeout(flush, 900); progress(); }
function state(t) { const el = box.querySelector('#hp-state'); if (el) el.textContent = t; }
function progress() {
  const el = box.querySelector('#hp-pct'); if (el) el.textContent = fa(percent(H.data)) + '٪ تکمیل';
  const m = box.querySelector('#hp-missing');
  if (m) { const open = m.querySelector('details')?.open; m.innerHTML = missingHtml(H.data); if (open && m.querySelector('details')) m.querySelector('details').open = true; }
  box.querySelectorAll('[data-sec]').forEach(x => { const n = SECTIONS[+x.dataset.sec][1].filter(f => !f[0].startsWith('note_') && !filled(H.data[f[0]])).length; x.textContent = n ? ` — ${fa(n)} مانده` : ' ✅'; });
}
async function flush() {
  clearTimeout(timer);
  if (sending) await sending;
  const hotel = H, store = mem, changes = { ...store };
  if (!hotel || !Object.keys(changes).length) return true;
  const k0 = pKey();
  sending = api('/api/profile/save', { body: { region_id: hotel.region_id, hotel: hotel.hotel, changes }, quiet: true, retry: true }).then(() => {
    for (const k in changes) if (JSON.stringify(store[k]) === JSON.stringify(changes[k])) delete store[k];
    setPending(store, k0); hotel.status = 'draft'; state('ذخیره شد ✓'); return true;
  }).catch(e => { state('⚠️ ذخیره نشد؛ دوباره تلاش می‌شود'); toast(e.message, true); if (e.offline) timer = setTimeout(flush, 15000); return false; });
  const ok = await sending; sending = null; return ok;
}

const btn = (act, label, cls) => `<button type="button" class="btn ${cls || ''}" data-act="${act}">${label}</button>`;
function field([k, label, type]) {
  const v = H.data[k], off = H.canEdit ? '' : ' disabled';
  if (type === 't' || type === 'n') return `<label class="hp-f"><span>${label}</span><input data-k="${k}" ${type === 'n' ? 'inputmode="decimal"' : ''} maxlength="500" value="${esc(v || '')}"${off}></label>`;
  const multi = !Array.isArray(type), opts = multi ? type.m : type;
  return `<div class="hp-f"><span>${label}</span><div class="hp-chips" data-k="${k}" data-multi="${multi ? 1 : ''}">${opts.map(o => `<button type="button" data-v="${esc(o)}" class="${(multi ? (v || []).includes(o) : v === o) ? 'on' : ''}"${off}>${esc(o)}</button>`).join('')}</div></div>`;
}

function list() {
  H = null;
  const order = { submitted: D.isApprover ? 0 : 3, returned: 1, draft: 2, new: 4, approved: 5 };
  const items = D.items.slice().sort((a, b) => order[a.status] - order[b.status] || a.hotel.localeCompare(b.hotel, 'fa'));
  box.innerHTML = `<div class="hp-head"><b>📋 شناسنامه هتل‌ها</b>${btn('close', 'بستن', 'small')}</div>
    ${D.canSetApprover ? `<label class="hp-f hp-card"><span>👤 تأییدکننده‌ی نهایی</span><select id="hp-approver"><option value="">انتخاب کنید…</option>${D.users.map(x => `<option value="${x.id}" ${x.id === D.approver ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}
    ${(D.peers || []).length ? `<label class="hp-f hp-card"><span>👁️ دیدن از نگاه مدیر ثابت (فقط مشاهده)</span><select id="hp-as"><option value="">صفحه‌ی خودم</option>${D.peers.map(x => `<option value="${x.id}" ${x.id === D.as ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}
    <input id="hp-q" placeholder="جستجوی هتل یا منطقه…">
    ${items.map(h => `<button type="button" class="hp-row" data-i="${D.items.indexOf(h)}"><b>${esc(h.hotel)}</b><span>${esc(h.city)} · ${esc(h.region)}</span><span>${STATUS[h.status]} · ${fa(percent(h.data))}٪ · ${fa(missing(h.data).length)} مورد مانده</span></button>`).join('') || '<div class="hp-card">هتلی برای شما ثبت نشده است.</div>'}`;
  box.querySelector('#hp-q').addEventListener('input', e => box.querySelectorAll('.hp-row').forEach(r => r.hidden = !r.textContent.includes(e.target.value.trim())));
  const as = box.querySelector('#hp-as');
  if (as) as.addEventListener('change', async () => { try { await load(+as.value); } catch (e) { toast(e.message, true); } });
  const sel = box.querySelector('#hp-approver');
  if (sel) sel.addEventListener('change', async () => { if (!sel.value) return; try { await api('/api/profile/approver', { body: { id: +sel.value } }); toast('تأییدکننده ثبت شد.'); await load(); } catch (e) { toast(e.message, true); } });
}

function detail() {
  const review = D.isApprover && H.status === 'submitted';
  box.innerHTML = `<div class="hp-head"><b>${esc(H.hotel)}</b>${btn('back', 'بازگشت', 'small')}</div>
    <div class="hp-card"><span>${esc(H.city)} · ${esc(H.region)}</span><br>${STATUS[H.status]} · <span id="hp-pct"></span> <span id="hp-state"></span>
    ${H.note ? `<p class="hp-note">دلیل برگشت: ${esc(H.note)}</p>` : ''}${H.ok_name ? `<p>تأیید: ${esc(H.ok_name)} — ${fmtTs(H.ok_t)}</p>` : ''}${H.by_name ? `<p>آخرین ویرایش: ${esc(H.by_name)}</p>` : ''}</div>
    <div class="hp-card" id="hp-missing"></div>
    ${SECTIONS.map((s, i) => `<details class="hp-card" ${i ? '' : 'open'}><summary>${s[0]}<small data-sec="${i}"></small></summary>${s[1].map(field).join('')}</details>`).join('')}
    <div class="hp-actions">${review ? `${btn('ok', '✅ تأیید نهایی')}${btn('return', '↩️ برگشت برای اصلاح')}` : ''}
    ${H.canEdit && ['draft', 'returned'].includes(H.status) || H.canEdit && H.status === 'new' ? btn('submit', '📤 ارسال برای تأیید') : ''}${btn('print', '🖨️ چاپ / PDF')}</div>`;
  progress();
}

async function load(as = D && box.querySelector('#hp-as') ? D.as : 0) { D = await api('/api/profile/list' + (as ? '?as=' + as : ''), { fresh: true }); list(); }
function close() { if (box) box.remove(); box = null; H = null; }
function showDetail(h) { H = h; mem = h.canEdit ? pending() : {}; Object.assign(H.data, mem); detail(); box.scrollTop = 0; if (Object.keys(mem).length) flush(); }

async function onClick(e) {
  const row = e.target.closest('.hp-row');
  if (row) return showDetail(D.items[+row.dataset.i]);
  const chip = e.target.closest('.hp-chips button');
  if (chip) {
    const g = chip.parentElement, was = chip.classList.contains('on');
    if (!g.dataset.multi) g.querySelectorAll('button').forEach(b => b.classList.remove('on'));
    chip.classList.toggle('on', !was);
    const on = [...g.querySelectorAll('.on')].map(b => b.dataset.v);
    change(g.dataset.k, g.dataset.multi ? on : on[0] || '');
    return;
  }
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  try {
    if (act === 'print') { box.querySelectorAll('details').forEach(d => d.open = true); window.print(); return; }
    const saved = !H || !H.canEdit || await flush();
    if (!saved && act !== 'back' && act !== 'close') return;
    clearTimeout(timer);
    if (act === 'close') return close();
    if (act === 'back') return direct ? close() : await load();
    const id = { region_id: H.region_id, hotel: H.hotel };
    if (act === 'submit') {
      if (!D.hasApprover) return toast('هنوز تأییدکننده تعیین نشده است.', true);
      if (percent(H.data) < 100 && !confirm(`${fa(percent(H.data))}٪ تکمیل شده است. ارسال شود؟`)) return;
      await api('/api/profile/submit', { body: id }); toast('برای تأیید ارسال شد.');
    } else {
      const note = act === 'return' ? (prompt('چه چیزی باید اصلاح شود؟') || '').trim() : '';
      if (act === 'return' && !note) return;
      await api('/api/profile/review', { body: { ...id, ok: act === 'ok', note, updated: H.updated } }); toast('ثبت شد.');
    }
    if (direct) return close();
    await load();
  } catch (err) { toast(err.message, true); }
}

function mount() {
  close(); D = null;
  box = document.createElement('div'); box.id = 'hp'; box.innerHTML = '<div class="hp-card">در حال بارگذاری…</div>';
  document.body.appendChild(box);
  box.addEventListener('input', e => { const k = e.target.dataset.k; if (k && e.target.tagName === 'INPUT') change(k, e.target.value); });
}
/* فهرست همه‌ی شناسنامه‌ها، یا اگر نام هتل داده شود مستقیم فرم همان هتل */
async function open(hotel, rid) {
  mount(); direct = !!hotel; box.addEventListener('click', onClick);
  try {
    if (!hotel) return await load();
    D = await api('/api/profile/list', { fresh: true });
    const L = D.items.filter(x => x.hotel === hotel), h = L.find(x => x.region_id === rid) || L[0];
    if (!h) throw new Error('شناسنامه‌ی این هتل پیدا نشد.');
    showDetail(h);
  } catch (e) { toast(e.message, true); close(); }
}
window.openProfile = () => open();
/* دکمه‌ی «🏨 اطلاعات هتل» مدیر ثابت: دو انتخاب */
window.openHotelMenu = (hotel, rid, back) => {
  mount();
  box.innerHTML = `<div class="hp-head"><b>🏨 ${esc(hotel)}</b><button type="button" class="btn small" data-m="x">بازگشت</button></div>
    <button type="button" class="hp-row" data-m="app"><b>📸 اطلاعات برای زائران</b><span>عکس، آدرس، تلفن و موقعیت که در اپ دیده می‌شود</span></button>
    <button type="button" class="hp-row" data-m="profile"><b>📋 شناسنامه هتل</b><span>فرم داخلی سازمان؛ زائران آن را نمی‌بینند</span></button>`;
  box.addEventListener('click', e => {
    const c = e.target.closest('[data-m]')?.dataset.m;
    if (!c) return;
    if (c === 'profile') return void open(hotel, rid);
    close();
    if (c === 'app') openHotelInfo(hotel, back);
  });
};
/* تأییدکننده‌ای که مدیر ثابت است منوی «اطلاعات هتل‌ها» ندارد؛ دکمه‌اش در صفحه‌ی خودش می‌آید */
window.profileApproverButton = async el => {
  try {
    const d = await api('/api/profile/list', { quiet: true });
    if (!d.isApprover || !el.isConnected || el.querySelector('#hp-review')) return;
    const n = d.items.filter(x => x.status === 'submitted').length;
    el.insertAdjacentHTML('afterbegin', `<button type="button" class="btn" id="hp-review">📋 تأیید شناسنامه‌ها (${fa(n)} در انتظار)</button>`);
    el.querySelector('#hp-review').addEventListener('click', () => open());
  } catch (e) {}
};

const style = document.createElement('style');
style.textContent = `#hp{position:fixed;inset:0;z-index:50;overflow:auto;background:#FAF6EE;color:#2A2116;padding:12px 12px 90px}#hp>*{max-width:640px;margin:0 auto 10px}
.hp-head{display:flex;justify-content:space-between;align-items:center;gap:8px}.hp-card{display:block;background:#fff;border:1px solid #e4dccb;border-radius:12px;padding:12px}
.hp-row{display:block;width:100%;text-align:right;background:#fff;border:1px solid #e4dccb;border-radius:12px;padding:12px;font:inherit;color:inherit}.hp-row span{display:block;font-size:.85em;opacity:.8}.hp-row[hidden]{display:none}
.hp-card summary{font-weight:700;padding:4px 0}.hp-f{display:block;margin-top:14px}.hp-f>span{display:block;margin-bottom:5px}
#hp input,#hp select{display:block;width:100%;box-sizing:border-box;padding:10px;border:1px solid #cfc5ae;border-radius:8px;font:inherit;font-size:16px;background:#fff;color:inherit}
.hp-chips{display:flex;flex-wrap:wrap;gap:6px}.hp-chips button{padding:9px 14px;border:1px solid #cfc5ae;border-radius:20px;background:#fff;color:inherit;font:inherit}.hp-chips button.on{background:#0E5A44;border-color:#0E5A44;color:#fff}
.hp-actions{display:flex;flex-wrap:wrap;gap:8px}.hp-note{color:#a4341f}
@media print{body>*:not(#hp){display:none!important}#hp{position:static;overflow:visible;background:#fff}#hp .btn,#hp-state{display:none}.hp-chips button:not(.on){display:none}.hp-chips button.on{color:#000;background:#fff}}`;
document.head.appendChild(style);
})();
