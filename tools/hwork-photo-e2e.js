// H WORK 서술형 사진 답안(2026-12-09 원장님 "백지테스트에는 학생이 사진을 업로드하는 기능", 리포트 100)
// LC_ALL=C.UTF-8 NODE_PATH=$(npm root -g) node tools/hwork-photo-e2e.js [캡처 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), os = require('os');
const ROOT = path.join(__dirname, '..'), SHOT = process.argv[2] || '', PORT = 8775;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
// 큰 사진(2400×1800 PNG) — 화면이 1600px JPEG 로 줄이는지 본다
function png(w, h) { const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 120)]); const raw = Buffer.concat(Array(h).fill(row));
  const crc = b => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const ch = (ty, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(ty), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]); }
const IMG = path.join(os.tmpdir(), 'hw-photo-test.png'); fs.writeFileSync(IMG, png(2400, 1800));
const DB = { photos: [], put: [], del: [], qa: [], post: [] };
function rpc(fn, p) {
  if (fn === 'hwork_submit') { DB.sub = p; return { ok: true, id: 9, key: 'k'.repeat(32), result: { got: 1, total: 1, count: 2, detail: { '1': { type: 'ox', mine: 'O', ok: true, ans: 'O' }, '2': { type: 'essay', mine: String(p.answers[2] || ''), ok: null, ans: '예시 답' } } }, student: { teacher: '이수경', code: p.code, school: p.school, grade: p.grade, name: p.name } }; }
  if (fn === 'hwork_photo_put') { DB.put.push(p); if (DB.photos.filter(x => x.q === p.q).length >= (p.q === '0' ? 5 : 3)) return { ok: false, error: '3장까지' }; DB.photos.push({ id: DB.photos.length + 1, q: p.q, data: p.data }); return { ok: true, id: DB.photos.length }; }
  if (fn === 'hwork_photo_list') return { ok: true, photos: DB.photos };
  if (fn === 'hwork_photo_del') { DB.del.push(p); DB.photos = DB.photos.filter(x => x.id !== p.pid); return { ok: true }; }
  if (fn === 'hwork_qa_list') return { ok: true, msgs: DB.qa };
  if (fn === 'hwork_qa_post') { DB.post.push(p); DB.qa.push({ id: 100 + DB.qa.length, q: p.q, who: '학생', body: p.text, at: '2026-12-20 20:00' }); return { ok: true, msgs: DB.qa, push: [] }; }
  return { ok: false };
}
const CODE = 'wkly shueguk 고1 1호 · DAY01 · 02 백지 테스트 · 화자의 세 모습';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await ctx.route('**/*', rt => { const u = rt.request().url();
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    if (u.includes('/rpc/hwork_list')) return rt.fulfill({ json: { ok: true, list: [{ teacher: '이수경', code: CODE, due: '', closed: false }] } });
    if (u.includes('/rpc/hwork_meta')) return rt.fulfill({ json: { ok: true, meta: { teacher: '이수경', code: CODE, count: 2, schools: ['무원고등학교'], items: { '1': { type: 'ox', sec: '문학 01 · 화자', lab: '1' }, '2': { type: 'essay', photo: true, sec: '문학 01 · 확인 시', lab: '1' } }, due: '', closed: false } } });
    const m = u.match(/\/rpc\/(hwork_[a-z_]+)/); if (m) return rt.fulfill({ json: rpc(m[1], JSON.parse(rt.request().postData() || '{}').p || {}) });
    return rt.fulfill({ body: '' }); });
  p.on('dialog', d => d.accept());
  await p.goto('http://localhost:' + PORT + '/hwork.html'); await p.waitForTimeout(600);
  await p.selectOption('#teacherSel', '이수경'); await p.waitForTimeout(300); await p.selectOption('#codeSel', CODE); await p.waitForTimeout(600);
  await p.click('.dnd-go'); await p.waitForTimeout(200);
  ok((await p.locator('.qsec').allTextContents()).join('|') === '문학 01 · 화자|문학 01 · 확인 시', '절 제목 두 개(교재 번호 — 2026-12-09)');
  ok((await p.textContent('#q2 .num')) === '1' && (await p.textContent('#om2')) === '1' && await p.locator('#omr .osep').count() === 1, '절마다 1번부터 · 답안표 구분');
  ok(await p.locator('#q2 .rvph label.add input[type=file]').count() === 1, '2번(백지 테스트) — [사진 올리기]');
  ok(await p.locator('#q1 .rvph').count() === 0, '1번(OX) — 사진 칸 없음');
  await p.setInputFiles('#q2 .rvph input[type=file]', IMG); await p.waitForTimeout(1200);
  ok(await p.locator('#q2 .rvph img').count() === 1, '사진 미리보기 1장');
  ok(await p.evaluate(() => PHOTOS[2][0].data.startsWith('data:image/jpeg') && PHOTOS[2][0].w === 1600 && PHOTOS[2][0].data.length <= 1400000), '1600px JPEG 로 줄임');
  ok((await p.textContent('#cnt')) === '1' && await p.evaluate(() => picks[2] === '(사진 답안)'), '글 없이 사진만 — 답한 문항으로 셈');
  await p.setInputFiles('#q2 .rvph input[type=file]', [IMG, IMG, IMG]); await p.waitForTimeout(2500);
  ok(await p.locator('#q2 .rvph img').count() === 3 && await p.locator('#q2 .rvph label.add').count() === 0, '3장까지 — 넘치면 올리기 버튼 숨김');
  await p.click('#q2 .rvph .x >> nth=2'); await p.waitForTimeout(200);
  ok(await p.locator('#q2 .rvph img').count() === 2, '× 로 한 장 빼기');
  await p.fill('#q2 textarea.eans', '덧붙이는 말'); ok(await p.evaluate(() => picks[2] === '덧붙이는 말'), '글을 적으면 그 글이 답');
  await p.fill('#q2 textarea.eans', ''); ok(await p.evaluate(() => picks[2] === '(사진 답안)'), '글을 지우면 다시 사진 답안');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= 391), '휴대폰 가로 넘침 없음');
  if (SHOT) await p.locator('#q2').screenshot({ path: SHOT + '/photo-quiz.png' });
  await p.click('#q1 .ox button:nth-child(1)');
  await p.selectOption('#schoolSel', '무원고등학교'); await p.selectOption('#gradeSel', '고1'); await p.fill('#name', '박보검');
  await p.click('#submit'); await p.waitForTimeout(1500);
  ok(DB.sub && DB.sub.answers[2] === '(사진 답안)', '제출 본문 — 2번 답 (사진 답안)');
  ok(DB.put.length === 2 && DB.put.every(x => x.id === 9 && x.key === 'k'.repeat(32) && x.q === '2' && x.data.startsWith('data:image/jpeg')), '제출 뒤 열쇠로 사진 2장 올림');
  await p.waitForTimeout(600); await p.evaluate(() => { document.querySelectorAll('.hpop,.hbg,#clearPop,[role=dialog]').forEach(e => e.closest('[id]') ? e.closest('[id]').remove() : e.remove()); RS.ui.open.add('2'); drawReport(); }); await p.waitForTimeout(400);
  const wt = await p.evaluate(() => { document.querySelectorAll('.hpop').forEach(x => x.remove()); localStorage.removeItem(CLR_KEY); RS.count = 2; clearShow(); const t0 = document.querySelector('.hpop').textContent; document.querySelectorAll('.hpop').forEach(x => x.remove()); localStorage.removeItem(CLR_KEY); RS.total = 0; RS.got = 0; RS.count = 1; clearShow(); const t = document.querySelector('.hpop').textContent; document.querySelectorAll('.hpop').forEach(x => x.remove()); RS.total = 1; RS.got = 1; RS.count = 2; return [t0, t]; });
  ok(wt[0].includes('서술형 1문항은 선생님 평가를 기다려요'), '채점 문항과 서술형이 섞이면 — 서술형은 평가를 기다린다고 안내');
  ok(wt[1].includes('제출했어요') && wt[1].includes('선생님 평가를 기다려요') && !wt[1].includes('0 / 0') && !wt[1].includes('모두 정답') && !wt[1].includes('클리어'), '서술형만 있는 과제 — 클리어·0/0 대신 평가 대기 팝업');
  ok(await p.locator('#rvq2 .rvph img').count() === 2, '결과 화면 — 2번 카드에 사진 2장');
  ok(await p.locator('.rv2 .sech').count() === 2 && (await p.textContent('#rvq2 .bd')) === '1' && await p.locator('.rv2 .rvbar .sep').count() === 1, '결과 화면 — 절 제목·교재 번호');
  ok(await p.locator('#rvq2 .rvph label.add').count() === 1, '결과 화면 — 사진 더 올리기');
  await p.setInputFiles('#rvq2 .rvph input[type=file]', IMG); await p.waitForTimeout(1500);
  ok(DB.put.length === 3 && await p.locator('#rvq2 .rvph img').count() === 3, '결과 화면에서 한 장 더 올림');
  await p.click('#rvq2 .rvph .x >> nth=0'); await p.waitForTimeout(500);
  ok(DB.del.length === 1 && DB.del[0].pid === 1 && await p.locator('#rvq2 .rvph img').count() === 2, '결과 화면에서 지우기');
  await p.click('#rvq2 .rvph img >> nth=0'); await p.waitForTimeout(200);
  ok(await p.locator('#rvLb img').count() === 1, '누르면 크게 보기');
  if (SHOT) await p.screenshot({ path: SHOT + '/photo-result.png', fullPage: true });
  await p.click('#rvLb'); ok(await p.locator('#rvLb').count() === 0, '다시 누르면 닫힘');
  ok(await p.locator('#rvq0').count() === 0, '선생님 과제 댓글이 없으면 댓글 칸·사진 칸 없음');
  DB.qa.push({ id: 90, q: '0', who: '선생님', name: '이수경', body: '여기에 첨부할 수 있어요!', at: '2026-12-20 19:53' });
  await p.evaluate(() => qaLoad()); await p.waitForTimeout(500);
  ok(await p.locator('#rvq0 .rvph label.add input[type=file]').count() === 1, '과제 댓글 — 학생 [사진 올리기] (2026-12-20)');
  await p.setInputFiles('#rvq0 .rvph input[type=file]', IMG); await p.waitForTimeout(1800);
  ok(DB.put.some(x => x.q === '0') && await p.locator('#rvq0 .rvph img').count() === 1, '과제 댓글 사진 올림 — q 0');
  ok(DB.post.length === 1 && DB.post[0].q === '0' && DB.post[0].text === '(사진 1장을 올렸어요)', '사진을 올리면 댓글 한 줄도 남김(선생님 알림)');
  ok(await p.locator('#rvq2 .rvph img').count() === 2, '서술형 2번 사진과 섞이지 않음');
  ok(!errs.length, '페이지 오류 없음 ' + errs.join(' / '));
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
