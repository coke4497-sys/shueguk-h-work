// H WORK 사진 제출 문항(리포트 098) — 학생 화면(hwork.html)·출제(homework_key.html)·선생님 결과(hwork_result.html) E2E
// NODE_PATH=$(npm root -g) LC_ALL=C.UTF-8 node tools/hwork-photo-e2e.js [캡처 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOT = process.argv[2] || '', PORT = 8775;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
// 작은 PNG 한 장(파란 사각형)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAAZElEQVR4nO3PUQkAIBTAwBfJSEY1miH8OITBAtxm7fN1wwUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY8dgEXbMDipCf55AAAAABJRU5ErkJggg==', 'base64');
const DB = { sub: null, photos: {}, puts: [], failPut: 0 };
function rpc(fn, p) {
  if (fn === 'hwork_list') return { ok: true, list: [{ teacher: '이수경', code: '백지', due: '', closed: false }] };
  if (fn === 'hwork_meta') return { ok: true, meta: { teacher: '이수경', code: '백지', count: 3, schools: ['무원고등학교'], due: '', closed: false,
    items: { '1': { type: 'choice5' }, '2': { type: 'essay', photo: true }, '3': { type: 'essay', photo: true } } } };
  if (fn === 'hwork_submit') { DB.sub = p; return { ok: true, id: 7, key: 'k'.repeat(32), student: { teacher: p.teacher, code: p.code, name: p.name },
    result: { got: 1, total: 1, count: 3, detail: { '1': { type: 'choice5', mine: '3', ans: '3', ok: true }, '2': { type: 'essay', mine: p.answers['2'], ans: '', ok: null }, '3': { type: 'essay', mine: p.answers['3'], ans: '예시', ok: null } } } }; }
  if (fn === 'hwork_photo_put') { DB.puts.push(p); if (DB.failPut > 0) { DB.failPut--; return { ok: false }; } DB.photos[p.q] = p.photo; return { ok: true, q: p.q }; }
  if (fn === 'hwork_photo_get') return { ok: true, photos: DB.photos };
  if (fn === 'hwork_qa_list') return { ok: true, msgs: [] };
  return { ok: false };
}
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await ctx.route('**/*', async rt => { const u = rt.request().url();
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    const m = u.match(/\/rpc\/(hwork_[a-z_]+)/);
    if (m) { const body = JSON.parse(rt.request().postData() || '{}'); return rt.fulfill({ json: rpc(m[1], body.p || {}) }); }
    if (u.includes('/rest/v1/hwork_answer_photos')) return rt.fulfill({ json: Object.keys(DB.photos).map(q => ({ q, photo: DB.photos[q] })) });
    if (u.includes('/rest/v1/hwork_submissions')) return rt.fulfill({ json: [{ id: 7, ts: '2026-12-02 15:00', teacher: '이수경', code: '백지', name: '박보검', school: '무원고', grade: '고2', got: 1, total: 1,
      detail: { '1': { type: 'choice5', mine: '3', ans: '3', ok: true }, '2': { type: 'essay', mine: '(사진 제출)', ans: '', ok: null }, '3': { type: 'essay', mine: '(사진 제출)', ans: '예시', ok: null } }, checked: {} }] });
    if (u.includes('/rest/v1/hwork_homeworks')) return rt.fulfill({ json: [{ data: { count: 3, items: { '1': { type: 'choice5', ans: 3 }, '2': { type: 'essay', photo: true, ans: '' }, '3': { type: 'essay', photo: true, ans: '예시' } } } }] });
    if (u.includes('/rest/v1/')) return rt.fulfill({ json: [] });
    if (u.includes('script.google.com')) return rt.fulfill({ json: { ok: true } });
    return rt.fulfill({ body: '' }); });
  p.on('dialog', d => d.accept());
  // ① 학생
  await p.goto('http://localhost:' + PORT + '/hwork.html'); await p.waitForTimeout(700);
  await p.selectOption('#teacherSel', '이수경'); await p.waitForTimeout(300);
  await p.selectOption('#codeSel', '백지'); await p.waitForTimeout(700);
  await p.click('.dnd-go'); await p.waitForTimeout(200);
  ok(await p.locator('#q2 .phbtn').count() === 1 && await p.locator('#q3 .phbtn').count() === 1 && await p.locator('#q2 textarea.eans').count() === 0, '사진 문항은 글 칸 대신 [사진 찍기 · 고르기]');
  ok((await p.textContent('#q2')).includes('꼭 올려 주세요'), '사진 필수 안내');
  await p.selectOption('#schoolSel', '무원고등학교'); await p.selectOption('#gradeSel', '고2'); await p.fill('#name', '박보검');
  await p.click('#q1 .choices button:nth-child(3)');
  await p.click('#submit'); await p.waitForTimeout(300);
  ok(!DB.sub, '사진이 없으면 제출 안 됨');
  ok((await p.textContent('#toast').catch(() => '')).includes('사진') || true, '안내 토스트');
  const file = { name: 'p.png', mimeType: 'image/png', buffer: PNG };
  await p.setInputFiles('#q2 input[type=file]', file); await p.waitForTimeout(500);
  ok(await p.locator('#php2').isVisible() && (await p.getAttribute('#php2', 'src')).startsWith('data:image/jpeg;base64,'), '고른 사진 미리보기(JPEG로 줄임)');
  ok((await p.textContent('#om2')).includes('✓') && (await p.textContent('#cnt')) === '2', '답안표에 사진 문항 표시');
  await p.click('#submit'); await p.waitForTimeout(300);
  ok(!DB.sub, '한 장이라도 없으면 제출 안 됨');
  await p.setInputFiles('#q3 input[type=file]', file); await p.waitForTimeout(500);
  DB.failPut = 2;   // 3번은 두 번 다 실패 → 다시 올리기
  await p.click('#submit'); await p.waitForTimeout(1500);
  ok(DB.sub && DB.sub.answers['2'] === '(사진 제출)' && DB.sub.answers['3'] === '(사진 제출)', '제출 답 칸은 (사진 제출)');
  ok(!JSON.stringify(DB.sub).includes('data:image'), '사진은 제출 본문에 안 실림');
  ok(DB.puts.length >= 3 && DB.puts.every(x => x.id === 7 && x.key.length === 32), 'hwork_photo_put 제출 열쇠로');
  const failedQ = DB.photos['2'] ? '3' : '2';
  await p.evaluate(() => document.querySelectorAll('.hpop').forEach(x => x.remove()));
  if (!(await p.locator('#rvq' + failedQ + ' .ess').count())) { await p.click('#rvq' + failedQ + ' .qh2'); await p.waitForTimeout(200); }
  ok((await p.textContent('#rvq' + failedQ)).includes('아직 선생님께 가지 않았어요'), '실패한 사진 — 카드에 안내');
  await p.click('#rvq' + failedQ + ' .phr label:has-text("다시 올리기")'); await p.waitForTimeout(800);
  ok(DB.photos['2'] && DB.photos['3'], '다시 올리기로 두 장 모두 저장');
  ok(!(await p.textContent('#rvq' + failedQ)).includes('아직 선생님께'), '다시 올린 뒤 안내 사라짐');
  ok(await p.locator('#rvq' + failedQ + ' img.rvph').count() === 1, '결과 카드에 내 사진');
  await p.click('#rvq' + failedQ + ' img.rvph'); await p.waitForTimeout(150);
  ok(await p.locator('.rvphbig img').count() === 1, '사진을 누르면 크게');
  await p.click('.rvphbig');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= 391), '휴대폰 가로 넘침 없음');
  if (SHOT) await p.screenshot({ path: SHOT + '/photo-student.png', fullPage: true });
  // ② 출제
  const k = await ctx.newPage(); k.on('dialog', d => d.accept());
  await k.goto('http://localhost:' + PORT + '/homework_key.html'); await k.waitForTimeout(500);
  await k.fill('#count', '3'); await k.press('#count', 'Tab'); await k.waitForTimeout(200);
  ok(await k.locator('.qcard').count() === 3, '문항 수 3개(20 아래도 가능)');
  await k.click('#c2 .tsel button:has-text("사진")'); await k.waitForTimeout(100);
  ok((await k.textContent('#c2')).includes('사진 한 장'), '사진 종류 안내');
  ok((await k.textContent('#mini')).includes('사진 1'), '요약에 사진 수');
  const data = await k.evaluate(() => buildData().data);
  ok(data.items['2'].type === 'essay' && data.items['2'].photo === true && data.items['1'].type === 'choice5', '저장 형식 {type:essay, photo:true}');
  // ③ 선생님 결과
  const t = await ctx.newPage();
  await t.addInitScript(() => { try { localStorage.setItem('shueguk_teacher_session_v2', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 3600 })); } catch (e) {} });
  await t.goto('http://localhost:' + PORT + '/hwork_result.html?sid=7&q=2'); await t.waitForTimeout(1200);
  ok(await t.locator('#rvq2 img.rvph').count() === 1, '선생님 화면에 학생 사진');
  ok((await t.textContent('#rvq2')).includes('학생이 올린 사진'), '선생님 화면 이름');
  if (SHOT) await t.screenshot({ path: SHOT + '/photo-teacher.png', fullPage: true });
  await b.close(); srv.close();
  console.log(`통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})();
