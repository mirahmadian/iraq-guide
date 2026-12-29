/* 📋 شناسنامه هتل — مدیر ثابت و مدیر منطقه پر می‌کنند، «تأییدکننده»ی انتخابی تأیید نهایی می‌کند */
const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS hotel_profile (region_id INTEGER NOT NULL, hotel TEXT NOT NULL, data TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL DEFAULT 'draft', note TEXT, by_name TEXT, updated INTEGER NOT NULL, ok_name TEXT, ok_t INTEGER, PRIMARY KEY (region_id, hotel))",
  'CREATE TABLE IF NOT EXISTS profile_cfg (k TEXT PRIMARY KEY, v TEXT NOT NULL)'
];
const RECENT = 'w.id IN (SELECT w2.id FROM weeks w2 WHERE w2.region_id = w.region_id ORDER BY w2.imported DESC LIMIT 3)';

export async function profileApi({ u, p, m, url, body, all, one, run, fail, full }) {
  for (const q of SCHEMA) await run(q);
  const approver = +((await one("SELECT v FROM profile_cfg WHERE k = 'approver'")) || {}).v || 0;
  const isApprover = approver === u.id;

  /* هتل‌هایی که این کاربر اجازه‌ی ویرایششان را دارد */
  const mine = async () => {
    const base = `SELECT DISTINCT w.region_id, e.hotel FROM entries e JOIN weeks w ON w.id = e.week_id`;
    if (u.role === 'super') return all(`${base} WHERE ${RECENT}`);
    if (u.role === 'region') return all(`${base} WHERE w.region_id = ? AND ${RECENT}`, u.region_id);
    return all(`${base} JOIN assign a ON a.entry_id = e.id WHERE a.user_id = ? AND ${RECENT}`, u.id);
  };
  const key = x => x.region_id + '|' + x.hotel;

  if (p === '/api/profile/list' && m === 'GET') {
    const own = await mine(), ownKeys = new Set(own.map(key));
    const saved = await all('SELECT * FROM hotel_profile');
    const map = new Map(own.map(h => [key(h), { region_id: h.region_id, hotel: h.hotel, data: '{}', status: 'new' }]));
    for (const s of saved) {
      const k = key(s);
      if (ownKeys.has(k) || u.role === 'super' || (u.role === 'region' && s.region_id === u.region_id) || (isApprover && s.status !== 'draft')) map.set(k, s);
    }
    const regions = await all('SELECT id, name, city FROM regions');
    const items = [...map.values()].map(h => {
      const r = regions.find(x => x.id === h.region_id) || {};
      return { ...h, data: JSON.parse(h.data), region: r.name || '', city: r.city || '', canEdit: ownKeys.has(key(h)) || u.role === 'super' || (u.role === 'region' && h.region_id === u.region_id) };
    });
    const canSetApprover = full(u);
    return {
      me: u.id, items, isApprover, hasApprover: !!approver, canSetApprover, approver,
      users: canSetApprover ? await all("SELECT id, name, role FROM users WHERE active = 1 AND IFNULL(viewer, 0) = 0 ORDER BY role DESC, name") : []
    };
  }

  if (m !== 'POST') fail(404, 'پیدا نشد');
  const b = await body();

  if (p === '/api/profile/approver') {
    if (!full(u)) fail(403, 'تأییدکننده را فقط مدیر سامانه انتخاب می‌کند.');
    const x = await one('SELECT id FROM users WHERE id = ? AND active = 1 AND IFNULL(viewer, 0) = 0', +b.id);
    if (!x) fail(400, 'کاربر پیدا نشد.');
    await run("INSERT OR REPLACE INTO profile_cfg (k, v) VALUES ('approver', ?)", String(x.id));
    return { ok: true };
  }

  const R = +b.region_id, hotel = String(b.hotel || '').slice(0, 200);
  const row = await one('SELECT * FROM hotel_profile WHERE region_id = ? AND hotel = ?', R, hotel);

  if (p === '/api/profile/review') {
    if (!isApprover) fail(403, 'تأیید نهایی فقط با کاربر تأییدکننده است.');
    if (!row || row.status !== 'submitted') fail(400, 'این شناسنامه در انتظار تأیید نیست.');
    if (row.updated !== +b.updated) fail(409, 'شناسنامه تغییر کرده است؛ دوباره بازش کنید.');
    const note = String(b.note || '').trim().slice(0, 500);
    if (!b.ok && !note) fail(400, 'دلیل برگشت را بنویسید.');
    await run('UPDATE hotel_profile SET status = ?, note = ?, ok_name = ?, ok_t = ?, updated = ? WHERE region_id = ? AND hotel = ?',
      b.ok ? 'approved' : 'returned', b.ok ? null : note, b.ok ? u.name : null, b.ok ? Date.now() : null, Date.now(), R, hotel);
    return { ok: true };
  }

  const allowed = u.role === 'super' || (u.role === 'region' && R === u.region_id) || (await mine()).some(x => x.region_id === R && x.hotel === hotel);
  if (!allowed || !(await one('SELECT 1 FROM entries e JOIN weeks w ON w.id = e.week_id WHERE w.region_id = ? AND e.hotel = ?', R, hotel) || row)) fail(403, 'این هتل به شما سپرده نشده است.');

  if (p === '/api/profile/save') {
    const changes = Object.entries(b.changes || {});
    if (!changes.length || changes.length > 100) fail(400, 'درخواست نامعتبر');
    for (const [k, v] of changes) if (!/^[a-z0-9_]{1,30}$/.test(k) || JSON.stringify(v ?? '').length > 2000) fail(400, 'مقدار نامعتبر یا خیلی بلند است.');
    await run('INSERT OR IGNORE INTO hotel_profile (region_id, hotel, updated) VALUES (?, ?, ?)', R, hotel, Date.now());
    for (const [k, v] of changes)
      await run(`UPDATE hotel_profile SET data = json_set(data, '$.${k}', json(?)), status = 'draft', ok_name = NULL, ok_t = NULL, by_name = ?, updated = ? WHERE region_id = ? AND hotel = ?`,
        JSON.stringify(v ?? ''), u.name, Date.now(), R, hotel);
    return { ok: true };
  }

  if (p === '/api/profile/submit') {
    if (!row) fail(400, 'هنوز چیزی ثبت نشده است.');
    if (row.status === 'approved') fail(400, 'این شناسنامه تأیید شده است.');
    await run("UPDATE hotel_profile SET status = 'submitted', note = NULL, updated = ? WHERE region_id = ? AND hotel = ?", Date.now(), R, hotel);
    return { ok: true };
  }
  fail(404, 'پیدا نشد');
}
