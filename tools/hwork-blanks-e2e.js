// H WORK 빈칸 과제 — 직접 입력 + 사진 (2026-12-10 원장님 "h work 빈칸 입력 과제는 직접 입력과 사진 올리기 모두 가능해야합니다", 리포트 104)
// LC_ALL=C.UTF-8 NODE_PATH=$(npm root -g) node tools/hwork-blanks-e2e.js [캡처 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), os = require('os');
const ROOT = path.join(__dirname, '..'), SHOT = process.argv[2] || '', PORT = 8776;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
// 큰 사진(2400×1800 PNG) — 화면이 1600px JPEG 로 줄이는지 본다
function png(w, h) { const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 120)]); const raw = Buffer.concat(Array(h).fill(row));
  const crc = b => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const ch = (ty, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(ty), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]); }
const IMG = path.join(os.tmpdir(), 'hw-blank-test.png'); fs.writeFileSync(IMG, png(2400, 1800));
const DB = { photos: [], put: [], del: [] };
function rpc(fn, p) {
  if (fn === 'hwork_submit') { DB.sub = p; return { ok: true, id: 9, key: 'k'.repeat(32), result: { got: 1, total: 1, count: 2, detail: { '1': { type: 'ox', mine: 'O', ok: true, ans: 'O' }, '2': { type: 'essay', mine: String(p.answers[2] || ''), ok: null, ans: '예시 답' } } }, student: { teacher: '이수경', code: p.code, school: p.school, grade: p.grade, name: p.name } }; }
  if (fn === 'hwork_photo_put') { DB.put.push(p); if (DB.photos.filter(x => x.q === p.q).length >= 3) return { ok: false, error: '3장까지' }; DB.photos.push({ id: DB.photos.length + 1, q: p.q, data: p.data }); return { ok: true, id: DB.photos.length }; }
  if (fn === 'hwork_photo_list') return { ok: true, photos: DB.photos };
  if (fn === 'hwork_photo_del') { DB.del.push(p); DB.photos = DB.photos.filter(x => x.id !== p.pid); return { ok: true }; }
  if (fn === 'hwork_qa_list') return { ok: true, msgs: [] };
  return { ok: false };
}
const CODE = 'wkly shueguk 고1 1호 · DAY01 · 01 문학 복습 빈칸 채우기';
const BL = [{ t: '문학 01 · 진달래꽃', n: 3 }, { t: '문학 02 · 서시', n: 2, h: '<div class="psg"><b>문학 02 · 서시</b></div><div class="psg">하늘을 우러러 <b>( 1 )</b> 부끄럼이 없기를, 잎새에 이는 <b>( 2 )</b>에도</div>' }];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await ctx.route('**/*', rt => { const u = rt.request().url();
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    if (u.includes('/rpc/hwork_list')) return rt.fulfill({ json: { ok: true, list: [{ teacher: '이수경', code: CODE, due: '', closed: false }] } });
    if (u.includes('/rpc/hwork_meta')) return rt.fulfill({ json: { ok: true, meta: { teacher: '이수경', code: CODE, count: 2, schools: ['무원고등학교'], items: { '1': { type: 'ox' }, '2': { type: 'essay', photo: true, bl: BL } }, due: '', closed: false } } });
    const m = u.match(/\/rpc\/(hwork_[a-z_]+)/); if (m) return rt.fulfill({ json: rpc(m[1], JSON.parse(rt.request().postData() || '{}').p || {}) });
    return rt.fulfill({ body: '' }); });
  p.on('dialog', d => d.accept());
  await p.goto('http://localhost:' + PORT + '/hwork.html'); await p.waitForTimeout(600);
  await p.selectOption('#teacherSel', '이수경'); await p.waitForTimeout(300); await p.selectOption('#codeSel', CODE); await p.waitForTimeout(600);
  await p.click('.dnd-go'); await p.waitForTimeout(200);
  ok((await p.locator('#q2 .blt:visible').allTextContents()).join('|') === '문학 01 · 진달래꽃' && await p.locator('#q2 .blg input:visible').count() === 3 && await p.locator('#q2 .bl input:visible').count() === 5, '절마다 빈칸 칸 — 3(글 없음: 칸 묶음) + 2 (문제지 입력)');
  ok(await p.locator('#q2 .blx .psg .blw input').count() === 2 && (await p.textContent('#q2 .blx')).includes('하늘을 우러러') && !(await p.textContent('#q2 .blx')).includes('( 1 )'), '교재 글이 있으면 글 속 ( n ) 자리에 칸 — 보면서 적음');
  // 빠른 제출 = 빈칸만, 문제지 입력 = 교재 글 속 칸(2026-12-10 원장님)
  await p.evaluate(() => qmodeSet('fast', true));
  ok(await p.locator('#q2 .blx').isHidden() && await p.locator('#q2 .blfast .blg input:visible').count() === 2 && await p.locator('#q2 .bl input:visible').count() === 5 && !(await p.textContent('#q2 .blfast')).includes('하늘을'), '빠른 제출 — 글 없이 빈칸만');
  await p.fill('#q2 .blfast input[data-bs="1"][data-bi="0"]', '한 점');
  await p.evaluate(() => qmodeSet('paper', true));
  ok(await p.locator('#q2 .blfast').isHidden() && (await p.inputValue('#q2 .blx input[data-bs="1"][data-bi="0"]')) === '한 점', '문제지 입력으로 바꿔도 적은 답 그대로');
  await p.evaluate(() => { document.querySelectorAll('#q2 .bl input').forEach(i => i.value = ''); blInput(2); });
  ok(await p.locator('#q2 .rvph label.add input[type=file]').count() === 1, '같은 문항에 [사진 올리기]도');
  ok((await p.textContent('#q2 .qtype')).includes('직접 입력 또는 사진'), '문항 머리 — 직접 입력 또는 사진');
  await p.fill('#q2 input[data-bs="0"][data-bi="0"]', '역겨워'); await p.fill('#q2 .blx input[data-bs="1"][data-bi="1"]', '바람');
  const want = '[문학 01 · 진달래꽃]\n1) 역겨워  2)   3) \n\n[문학 02 · 서시]\n1)   2) 바람';
  ok(await p.evaluate(w => picks[2] === w, want) && (await p.textContent('#cnt')) === '1', '적은 칸 → 예시 답과 같은 꼴 답 글 · 답한 문항');
  await p.evaluate(() => { document.querySelectorAll('#q2 .bl input').forEach(i => i.value = ''); blInput(2); });
  ok(await p.evaluate(() => picks[2] === undefined), '다 지우면 답 없음');
  await p.setInputFiles('#q2 .rvph input[type=file]', IMG); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => picks[2] === '(사진 답안)'), '사진만 — (사진 답안)');
  await p.evaluate(w => blFill(2, w), want);
  ok((await p.inputValue('#q2 input[data-bs="0"][data-bi="0"]')) === '역겨워' && (await p.inputValue('#q2 .blx input[data-bs="1"][data-bi="1"]')) === '바람' && (await p.inputValue('#q2 .blfast input[data-bs="1"][data-bi="1"]')) === '바람' && await p.evaluate(w => picks[2] === w, want), '이어 풀기 — 답 글을 칸에 다시 채움(사진과 함께)');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= 391), '휴대폰 가로 넘침 없음');
  if (SHOT) await p.locator('#q2').screenshot({ path: SHOT + '/blank-quiz.png' });
  await p.click('#q1 .ox button:nth-child(1)');
  await p.selectOption('#schoolSel', '무원고등학교'); await p.selectOption('#gradeSel', '고1'); await p.fill('#name', '박보검');
  await p.click('#submit'); await p.waitForTimeout(1500);
  ok(DB.sub && DB.sub.answers[2] === want, '제출 본문 — 적은 답 글');
  ok(DB.put.length === 1 && DB.put[0].q === '2', '제출 뒤 사진도 올림');
  ok(!errs.length, '페이지 오류 없음 ' + errs.join(' / '));
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
