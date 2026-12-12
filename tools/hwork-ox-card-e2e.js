// H WORK OX 퀴즈 = 한 문항씩 바로 정답·해설, 오답하기 없음 — 2026-12-12 원장님 (리포트 109)
// 서버 hwork_meta 가 모든 문항이 OX 인 과제에 card·key·ex 를 붙여 준다고 보고, 화면은 지금 문항의 지문만 보인다.
// LC_ALL=C.UTF-8 NODE_PATH=$(npm root -g) node tools/hwork-ox-card-e2e.js [캡처 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOT = process.argv[2] || '', PORT = 8782;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
const CODE = 'Shuefit 문학: 멸치 · 01 OX 쉬움 (3)';
const ITEMS = { '1': { type: 'ox', card: true, key: 'O', ex: '멸치는 굳어 버린 삶을 뜻합니다.' },
                '2': { type: 'ox', card: true, key: 'X', ex: '화자는 비판적입니다.' },
                '3': { type: 'ox', card: true, key: 'O', ex: '두 번째 지문 해설' } };
let SUB = null;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await ctx.route('**/*', rt => { const u = rt.request().url(), body = JSON.parse(rt.request().postData() || '{}').p || {};
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    if (u.includes('/rpc/hwork_list')) return rt.fulfill({ json: { ok: true, list: [{ teacher: '이수경', code: CODE, due: '', closed: false }] } });
    if (u.includes('/rpc/hwork_meta')) return rt.fulfill({ json: { ok: true, meta: { teacher: '이수경', code: CODE, count: 3, schools: ['무원고등학교'], items: ITEMS, due: '', closed: false, bank: true, style: 'real' } } });
    if (u.includes('/rpc/hwork_qs')) return rt.fulfill({ json: { ok: true, style: 'real', items: {
        '1': { html: '<div class="rq"><div class="stem">멸치는 굳은 삶을 뜻한다.</div></div>', pid: 'P1' },
        '2': { html: '<div class="rq"><div class="stem">화자는 예찬한다.</div></div>', pid: 'P1' },
        '3': { html: '<div class="rq"><div class="stem">둘째 지문 문항</div></div>', pid: 'P2' } },
      passages: { P1: '<div class="psg">첫째 지문 멸치</div>', P2: '<div class="psg">둘째 지문 버팀목</div>' } } });
    if (u.includes('/rpc/hwork_submit')) { SUB = body; return rt.fulfill({ json: { ok: true, id: 9, key: 'k'.repeat(32), result: { got: 2, total: 3, count: 3,
        detail: { '1': { type: 'ox', mine: 'O', ok: true, ans: 'O' }, '2': { type: 'ox', mine: 'O', ok: false, ans: '' }, '3': { type: 'ox', mine: 'O', ok: true, ans: 'O' } } },
        student: { teacher: '이수경', code: CODE, school: body.school, grade: body.grade, name: body.name } } }); }
    if (u.includes('/rpc/')) return rt.fulfill({ json: { ok: false } });
    return rt.fulfill({ body: '' }); });
  await p.goto('http://localhost:' + PORT + '/hwork.html'); await p.waitForTimeout(600);
  await p.selectOption('#teacherSel', '이수경'); await p.waitForTimeout(300); await p.selectOption('#codeSel', CODE); await p.waitForTimeout(800);
  await p.selectOption('#schoolSel', { index: 1 }).catch(() => {}); await p.selectOption('#gradeSel', { index: 1 }).catch(() => {}); await p.fill('#name', '박보검');
  await p.click('.dnd-go'); await p.waitForTimeout(200);
  ok(await p.locator('#qwrap.cards').count() === 1 && await p.locator('#q2:visible').count() === 0, 'OX 퀴즈도 한 문항씩');
  ok(await p.locator('.gqp:visible').count() === 1 && /첫째 지문/.test(await p.textContent('.gqp.cur')), '지금 문항의 지문만 보임');
  await p.locator('#q1 .ox button').first().click(); await p.waitForTimeout(300);
  { const t = await p.textContent('#cdk1'); ok(/정답이에요/.test(t) && /굳어 버린 삶/.test(t), 'OX — 누르면 바로 정답·해설'); }
  await p.click('#cdgo1'); await p.waitForTimeout(100);
  ok(/첫째 지문/.test(await p.textContent('.gqp.cur')), '같은 지문 문항은 같은 지문');
  await p.locator('#q2 .ox button').first().click(); await p.waitForTimeout(300);
  { const t = await p.textContent('#cdk2'); ok(/아쉬워요/.test(t) && /비판적/.test(t), '틀리면 바로 정답·해설'); }
  await p.click('#cdgo2'); await p.waitForTimeout(100);
  ok(await p.locator('.gqp:visible').count() === 1 && /둘째 지문/.test(await p.textContent('.gqp.cur')), '다음 지문으로 바뀜');
  await p.locator('#q3 .ox button').first().click(); await p.waitForTimeout(300);
  if (SHOT) await p.screenshot({ path: SHOT + '/ox-card.png' });
  await p.click('#cdgo3'); await p.waitForTimeout(800);
  ok(SUB && SUB.answers[2] === 'O', '제출 본문');
  ok(await p.evaluate(() => RS.card === true && RS.stage === 'done'), '오답하기 없이 끝');
  ok(!errs.length, '페이지 오류 없음 ' + errs.join(' / '));
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
