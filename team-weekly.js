'use strict';
/* گزارش هفتگی با قالب سرپرست مناطق (نمونه‌ی RepotHaftehV7): اکسل رنگی و نسخه‌ی چاپی/PDF.
   داده از /api/admin/weekly می‌آید؛ هر گزارش ثبت‌شده یک ردیف، پاسخ هر سؤال فرم یک ستون. */
(() => {
  const HEAD_BG = 'FCE4D6', BAND_BG = 'DDEBF7', NAME_C = '1F3FBF', BORDER = 'A6A6A6';
  /* ستون‌هایی که در نسخه‌ی PDF نمونه نبودند (فقط در اکسل) */
  const XL_ONLY = ['نتیجه گزارش', 'نقص‌های باز', 'آخرین به‌روزرسانی', 'امتیاز مدیر منطقه به هتل', 'ملاحظات مدیر منطقه'];
  const ROT = new Set(['ورود کاروان', 'خروج کاروان']);   /* به‌اضافه‌ی همه‌ی ستون‌های سؤال فرم */

  /* نوع هر ستون: ستون‌های سؤال فرم بین «توضیح کلی» و «آخرین به‌روزرسانی» هستند */
  const kinds = d => { const a = d.head.indexOf('توضیح کلی') + 1; return d.head.map((h, i) => i >= a && i < a + d.nq ? 'q' : ROT.has(h) ? 'date' : h); };

  async function load(week) { return api('/api/admin/weekly?week=' + week, { fresh: true, busyLabel: 'در حال آماده‌سازی گزارش هفتگی…' }); }

  /* ── اکسل ── */
  async function excel(d) {
    const X = await loadXlsx(), K = kinds(d), head = ['ردیف', ...d.head], n = head.length;
    const bd = { style: 'thin', color: { rgb: BORDER } }, border = { top: bd, bottom: bd, left: bd, right: bd };
    const font = (o = {}) => ({ name: 'Tahoma', sz: 9, ...o });
    const nameAt = Math.max(1, n - 6);   /* عنوان در ستون‌های اول، نام مدیر منطقه (آبی) در چند ستون آخر */
    const aoa = [['به نام خدا'], [d.title, ...Array(nameAt - 1).fill(''), d.manager], head, ...d.rows.map((r, i) => [i + 1, ...r])];
    const ws = X.utils.aoa_to_sheet(aoa);
    const at = (r, c) => ws[X.utils.encode_cell({ r, c })] || (ws[X.utils.encode_cell({ r, c })] = { t: 's', v: '' });
    at(0, 0).s = { font: font({ sz: 11 }), alignment: { horizontal: 'center', vertical: 'center' } };
    at(1, 0).s = { font: font({ sz: 13, bold: true }), alignment: { horizontal: 'center', vertical: 'center', readingOrder: 2 } };
    at(1, nameAt).s = { font: font({ sz: 13, bold: true, color: { rgb: NAME_C } }), alignment: { horizontal: 'right', vertical: 'center', readingOrder: 2 } };
    head.forEach((h, c) => {
      const k = c ? K[c - 1] : '', rot = k === 'q' || k === 'date';
      at(2, c).s = { font: font({ bold: true }), fill: { patternType: 'solid', fgColor: { rgb: HEAD_BG } }, border,
        alignment: { horizontal: 'center', vertical: rot ? 'bottom' : 'center', wrapText: true, readingOrder: 2, ...(rot ? { textRotation: 90 } : {}) } };
    });
    d.rows.forEach((r, i) => head.forEach((h, c) => {
      const k = c ? K[c - 1] : '', rot = k === 'q' || k === 'date', cl = at(i + 3, c);
      cl.s = { font: font(), border, ...(i % 2 ? { fill: { patternType: 'solid', fgColor: { rgb: BAND_BG } } } : {}),
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true, readingOrder: 2, ...(rot ? { textRotation: 90 } : {}) } };
      if (c === 0 || h === 'تعداد زائر') { if (cl.v !== '' && !isNaN(+cl.v)) { cl.t = 'n'; cl.v = +cl.v; } }
    }));
    ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: n - 1 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: nameAt - 1 } }, { s: { r: 1, c: nameAt }, e: { r: 1, c: n - 1 } }];
    const W = { 'ردیف': 4, 'مدیر ثابت': 11, 'هتل': 10, 'شرکت مجری': 15, 'شرکت سیاحه': 10, date: 5, 'تعداد زائر': 6, 'نتیجه گزارش': 9, 'نقص‌های باز': 9, 'آشپز': 11, 'توضیح کلی': 32, q: 6,
      'آخرین به‌روزرسانی': 15, 'امتیاز مدیر منطقه به هتل': 10, 'ملاحظات مدیر منطقه': 24 };
    ws['!cols'] = head.map((h, c) => ({ wch: W[c ? K[c - 1] : h] || W[h] || 12 }));
    ws['!rows'] = [{ hpt: 18 }, { hpt: 24 }, { hpt: 150 }, ...d.rows.map(() => ({ hpt: 80 }))];
    ws['!autofilter'] = { ref: X.utils.encode_range({ s: { r: 2, c: 0 }, e: { r: Math.max(2, aoa.length - 1), c: n - 1 } }) };
    ws['!margins'] = { left: 0.25, right: 0.25, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 };
    const wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
    X.utils.book_append_sheet(wb, ws, 'گزارش هفتگی');
    X.writeFile(wb, fileName(d) + '.xlsx');
  }
  const fileName = d => String(d.file).replace(/[\\/:*?"<>|]/g, '-').replace(/‌/g, ' ');

  /* ── نسخه‌ی چاپی (PDF): A4 افقی، سرستون در هر صفحه تکرار می‌شود ── */
  function print(d) {
    const K = kinds(d), keep = d.head.map((h, i) => !XL_ONLY.includes(h) ? i : -1).filter(i => i >= 0);
    const rot = i => K[i] === 'q' || K[i] === 'date', cls = i => K[i] === 'q' || K[i] === 'date' ? 'wk-r' : K[i] === 'توضیح کلی' ? 'wk-dsc' : K[i] === 'شرکت مجری' ? 'wk-co' : '';
    const box = document.createElement('div'); box.id = 'wk-print'; box.dir = 'rtl';
    box.innerHTML = `<div class="wk-b">به نام خدا</div><div class="wk-t">${esc(d.title)} &nbsp; <b>${esc(d.manager)}</b></div>
      <table><thead><tr><th>ردیف</th>${keep.map(i => `<th class="${cls(i)}">${rot(i) ? `<span>${esc(d.head[i])}</span>` : esc(d.head[i])}</th>`).join('')}</tr></thead>
      <tbody>${d.rows.map((r, n) => `<tr${n % 2 ? ' class="wk-bd"' : ''}><td>${fa(n + 1)}</td>${keep.map(i => `<td class="${cls(i)}">${rot(i) && r[i] !== '' ? `<span>${esc(r[i])}</span>` : esc(r[i])}</td>`).join('')}</tr>`).join('')
        || `<tr><td colspan="${keep.length + 1}">برای این هفته هنوز گزارشی ثبت نشده است.</td></tr>`}</tbody></table>`;
    /* روی صفحه دیده نمی‌شود (فقط در چاپ)؛ اگر afterprint نیامد، چاپ بعدی نسخه‌ی قبلی را برمی‌دارد */
    const old = document.getElementById('wk-print'); if (old) old.remove();
    document.body.appendChild(box); document.body.classList.add('wk-printing');
    const t0 = document.title; document.title = fileName(d);   /* نام پیش‌فرض فایل PDF */
    const done = () => { document.body.classList.remove('wk-printing'); document.title = t0; removeEventListener('afterprint', done); };
    addEventListener('afterprint', done);
    setTimeout(() => window.print(), 60);
  }

  /* دکمه‌ها در داشبورد مدیر منطقه */
  window.weeklyReport = async (week, kind, btn) => {
    const t = btn && btn.innerHTML; if (btn) { btn.disabled = true; btn.textContent = '⏳ در حال آماده‌سازی…'; }
    try {
      const d = await load(week);
      if (!d.rows.length) toast('برای این هفته هنوز گزارشی ثبت نشده است.', true);
      else if (kind === 'pdf') { print(d); toast('در پنجره‌ی چاپ، «ذخیره به‌صورت PDF» (Save as PDF) را انتخاب کنید.'); }
      else { await excel(d); toast('اکسل گزارش هفتگی دانلود شد.'); }
    } catch (e) { toast(e.message, true); }
    if (btn) { btn.disabled = false; btn.innerHTML = t; }
  };
})();
