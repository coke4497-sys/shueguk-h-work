// H WORK 버튼으로 답 고르기(2026-12-02) — 단답(text)에 btns(고를 말)·grid(품사·문장 성분 칸)
// NODE_PATH=$(npm root -g) node tools/hwork-btns-e2e.js [캡처 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOT = process.argv[2] || '', PORT = 8774;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
const P = [['명', '명사'], ['대', '대명사'], ['동', '동사'], ['형', '형용사'], ['조', '조사']], S = [['주', '주어'], ['목', '목적어'], ['서', '서술어']];
const GRID = { lines: [[{ w: ['아기', '가'], e: 1 }, { w: ['웃는다'], e: 1 }]], P, S };
const KEY = { '1': { type: 'text', ans: '채무', btns: ['사회 방언', '채무', '계층'] }, '2': { type: 'text', ans: '[명 조]주 [동]서', grid: GRID }, '3': { type: 'ox', ans: 'O' }, '4': { type: 'text', ans: '바다, 매우', btns: ['바다', '먹-', '매우', '-다'], multi: true } };
const norm = s => String(s || '').replace(/\s+/g, '');
const DB = {};
function rpc(fn, p) {
  if (fn === 'hwork_submit') { DB.sub = p; const d = {}; let got = 0;
    for (const q in KEY) { const ok = KEY[q].multi ? [...new Set(String(p.answers[q]||'').split(',').map(norm).filter(Boolean))].sort().join() === KEY[q].ans.split(',').map(norm).sort().join() : norm(p.answers[q]) === norm(KEY[q].ans); if (ok) got++; d[q] = { type: KEY[q].type, mine: String(p.answers[q] || ''), ok }; if (ok) d[q].ans = KEY[q].ans; }
    DB.d = d; return { ok: true, id: 7, key: 'k'.repeat(32), result: { got, total: 4, count: 4, detail: d }, student: { teacher: p.teacher, code: p.code, school: p.school, grade: p.grade, name: p.name } }; }
  if (fn === 'hwork_retry_state') return { ok: true, stage: 'fix', teacher: '이수경', code: 'B', name: '박보검', got: 2, total: 3, detail: DB.d, review: {}, answers: {} };
  if (fn === 'hwork_fix') { DB.fix = p; return { ok: true, q: p.q, correct: norm(p.pick) === norm(KEY[p.q].ans), tries: 1, cleared: 1, total: 1, done: true, ans: KEY[p.q].ans }; }
  if (fn === 'hwork_qa_list') return { ok: true, msgs: [] };
  return { ok: false };
}
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  await ctx.route('**/*', rt => { const u = rt.request().url();
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    if (u.includes('/rpc/hwork_list')) return rt.fulfill({ json: { ok: true, list: [{ teacher: '이수경', code: 'B', due: '', closed: false }] } });
    if (u.includes('/rpc/hwork_meta')) return rt.fulfill({ json: { ok: true, meta: { teacher: '이수경', code: 'B', count: 4, schools: ['무원고등학교'],
      items: { '1': { type: 'text', btns: KEY[1].btns }, '2': { type: 'text', grid: GRID }, '3': { type: 'ox' }, '4': { type: 'text', btns: KEY[4].btns, multi: true } }, due: '', closed: false } } });
    const m = u.match(/\/rpc\/(hwork_[a-z_]+)/); if (m) return rt.fulfill({ json: rpc(m[1], JSON.parse(rt.request().postData() || '{}').p || {}) });
    return rt.fulfill({ body: '' }); });
  p.on('dialog', d => d.accept());
  await p.goto('http://localhost:' + PORT + '/hwork.html'); await p.waitForTimeout(600);
  await p.selectOption('#teacherSel', '이수경'); await p.waitForTimeout(300); await p.selectOption('#codeSel', 'B'); await p.waitForTimeout(600);
  await p.click('.dnd-go'); await p.waitForTimeout(200);
  ok(await p.locator('#q1 input.tans').count() === 0 && (await p.locator('#pb1 button').allTextContents()).join('|') === '사회 방언|채무|계층', '1번 — 입력칸 대신 말 버튼 3개');
  await p.click('#pb1 button:nth-child(2)');
  ok((await p.textContent('#ph1')).includes('채무 골랐어요') && (await p.textContent('#om1')).includes('✓'), '누르면 고른 말 안내·답안표');
  await p.click('#pb1 button:nth-child(2)'); ok(!(await p.locator('#pb1 button.sel').count()) && (await p.textContent('#cnt')) === '0', '다시 누르면 지움');
  await p.click('#pb1 button:nth-child(2)');
  ok(await p.locator('#pg2 .gc').count() === 5 && await p.locator('#pg2 .gc.s').count() === 2, '2번 — 품사 칸 3·성분 칸 2');
  await p.click('#pc2_0'); ok((await p.textContent('#pp2')).includes('품사') && await p.locator('#pp2 button').count() === 5, '품사 칸을 누르면 품사 버튼');
  await p.click('#pp2 button:has(small:text-is("명사"))');
  ok((await p.textContent('#pc2_0')) === '명' && (await p.textContent('#pp2')).includes('2번째'), '고르면 칸에 채우고 다음 칸으로');
  await p.click('#pp2 button:has(small:text-is("조사"))');
  ok(await p.evaluate(() => GS.p2.cur) === 3, '품사 줄을 먼저 — 「가」 다음은 「웃는다」 품사 칸(성분 칸 아님)');
  for (const v of ['동', '주']) await p.click(`#pp2 button:has(small:text-is("${({조:'조사',주:'주어',동:'동사'})[v]}"))`);
  ok((await p.textContent('#ph2')).includes('남은 칸 1'), '남은 칸 안내');
  await p.click('#pc2_2'); await p.click('#pp2 button:has(small:text-is("목적어"))');   // 성분 일부러 틀리게 바꿈
  await p.click('#pc2_4'); await p.click('#pp2 button:has(small:text-is("서술어"))');
  ok((await p.textContent('#ph2')).includes('모든 칸을 채웠어요'), '모두 채움');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= 391), '휴대폰 가로 넘침 없음');
  if (SHOT) await p.locator('#q2').screenshot({ path: SHOT + '/btn-grid.png' });
  await p.click('#q3 .ox button:nth-child(1)');
  ok((await p.textContent('#q4 .qtype')) === '모두 고르기' && (await p.textContent('#ph4')).includes('모두'), '4번 — 모두 고르기 안내');
  await p.click('#pb4 button:nth-child(3)'); await p.click('#pb4 button:nth-child(1)'); await p.click('#pb4 button:nth-child(4)');
  ok(await p.locator('#pb4 button.sel').count() === 3 && await p.evaluate(() => picks[4] === '바다, 매우, -다'), '여러 개 켜짐 · 버튼 순서대로 이음');
  await p.click('#pb4 button:nth-child(4)'); ok(await p.evaluate(() => picks[4] === '바다, 매우'), '다시 누르면 그것만 꺼짐');
  await p.selectOption('#schoolSel', '무원고등학교'); await p.selectOption('#gradeSel', '고2'); await p.fill('#name', '박보검');
  await p.click('#submit'); await p.waitForTimeout(700);
  ok(DB.sub && DB.sub.answers[1] === '채무' && DB.sub.answers[2] === '[명 조]목 [동]서', '제출 본문 — 고른 말·칸 답 글 ' + JSON.stringify(DB.sub && DB.sub.answers));
  ok(DB.d[1].ok && !DB.d[2].ok && DB.d[4].ok && DB.sub.answers[4] === '바다, 매우', '1번 정답·2번 오답·4번(모두 고르기) 정답');
  ok(await p.locator('#rv2 .gg .gc').count() === 5 && await p.locator('#rv2 input.tans').count() === 0, '오답하기 — 다시 고르는 칸도 버튼 칸');
  ok((await p.textContent('#rc2_2')) === '목', '오답하기 칸은 틀린 답을 채운 채로 열림');
  await p.click('#rc2_2'); await p.click('#rp2 button:has(small:text-is("주어"))');
  await p.fill('#rv2 textarea[data-f=ww]', '조사 뒤를 잘못 봤다');
  await p.click('#fixBtn2'); await p.waitForTimeout(500);
  ok(DB.fix && DB.fix.pick === '[명 조]주 [동]서', '재채점 답 글 ' + (DB.fix && DB.fix.pick));
  if (SHOT) await p.screenshot({ path: SHOT + '/btn-result.png', fullPage: true });
  // 결과 화면을 바로 열면(이어 하기·학생 페이지) meta 가 없어 '다시 고른 답'이 글 입력칸이 되던 문제(2026-12-03)
  const p2 = await ctx.newPage(); p2.on('dialog', d => d.accept());
  await p2.goto('http://localhost:' + PORT + '/hwork.html'); await p2.waitForTimeout(500);
  await p2.evaluate(d => fromState(7, 'k'.repeat(32), { teacher: '이수경', code: 'B', name: '박보검', got: 2, total: 3, detail: d, review: {}, answers: {} }), DB.d);
  await p2.waitForTimeout(800);
  ok(await p2.locator('#rv2 .gg .gc').count() === 5 && await p2.locator('#rv2 input.tans').count() === 0, '바로 연 결과 화면 — 오답하기 칸도 버튼 칸');
  ok(await p2.locator('#rv1 .lbtns button').count() === 3 || !(await p2.locator('#rv1').count()), '바로 연 결과 화면 — 말 버튼 문항도 버튼');
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
