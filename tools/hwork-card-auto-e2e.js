// H WORK 버튼·단답만인 과제 = 한 문항씩 바로 정답(card auto, 리포트 117) — 바탕은 hwork-card-voca-e2e.js
// H WORK 한 화면 한 문항 빈칸(card) — 2026-12-11 원장님 "화면 하나에 하나의 문항만 띄우고 정답을 입력 · 제출을 누르면 정답이 보입니다 ·
// 정확한 정답을 입력한 개수가 집계되고 오답을 하지는 않아요" (리포트 105)
// LC_ALL=C.UTF-8 NODE_PATH=$(npm root -g) node tools/hwork-card-e2e.js [캡처 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOT = process.argv[2] || '', PORT = 8786;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
const CODE = 'wkly shueguk 고1 1호 · DAY02 · 03 문법';
// 2026-12-17 원장님 "버튼 누르는 문제나 단답형 문제는 오답처리를 하지 않고 문제를 푼 후 답을 바로 보여주세요" — 리포트 117 auto
const ITEMS = { '1': { type: 'text', card: true, auto: true, key: '어간' },
                '2': { type: 'text', card: true, auto: true, key: '주어', btns: ['주어', '목적어', '서술어'] },
                '3': { type: 'text', card: true, auto: true, key: '어미' },
                '4': { type: 'ox', card: true, auto: true, key: 'O' } };
const QS = { '1': '다음 빈칸에 들어갈 말을 쓰시오.<br>‘먹다’에서 ‘먹-’은 (    )이다.', '2': '‘아기가’의 문장 성분은?', '3': '‘-다’는 무엇인가?', '4': '‘먹었다’의 ‘-었-’은 선어말 어미이다.' };
let SUB = null;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  await ctx.route('**/*', rt => { const u = rt.request().url(), body = JSON.parse(rt.request().postData() || '{}').p || {};
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    if (u.includes('/rpc/hwork_list')) return rt.fulfill({ json: { ok: true, list: [{ teacher: '이수경', code: CODE, due: '', closed: false }] } });
    if (u.includes('/rpc/hwork_meta')) return rt.fulfill({ json: { ok: true, meta: { teacher: '이수경', code: CODE, count: 4, schools: ['무원고등학교'], items: ITEMS, due: '', closed: false, bank: true, style: 'real' } } });
    if (u.includes('/rpc/hwork_qs')) return rt.fulfill({ json: { ok: true, items: Object.fromEntries(Object.entries(QS).map(([k, v]) => [k, { html: '<div class="rq"><div class="stem">' + v + '</div></div>' }])), passages: {} } });
    if (u.includes('/rpc/hwork_submit')) { SUB = body; return rt.fulfill({ json: { ok: true, id: 9, key: 'k'.repeat(32), result: { got: 3, total: 4, count: 4,
        detail: { '1': { type: 'text', mine: '어근', ok: false, ans: '' }, '2': { type: 'text', mine: '주어', ok: true, ans: '주어' }, '3': { type: 'text', mine: '어미', ok: true, ans: '어미' }, '4': { type: 'ox', mine: 'O', ok: true, ans: 'O' } } },
        student: { teacher: '이수경', code: CODE, school: body.school, grade: body.grade, name: body.name } } }); }
    if (u.includes('/rpc/')) return rt.fulfill({ json: { ok: false } });
    return rt.fulfill({ body: '' }); });
  await p.goto('http://localhost:' + PORT + '/hwork.html'); await p.waitForTimeout(600);
  await p.selectOption('#teacherSel', '이수경'); await p.waitForTimeout(300); await p.selectOption('#codeSel', CODE); await p.waitForTimeout(800);
  await p.selectOption('#schoolSel', { index: 1 }).catch(() => {}); await p.selectOption('#gradeSel', { index: 1 }).catch(() => {}); await p.fill('#name', '박보검');
  await p.click('.dnd-go'); await p.waitForTimeout(200);
  ok(await p.locator('#qwrap.cards').count() === 1 && await p.locator('#q1:visible').count() === 1, '버튼·단답만인 과제도 한 문항씩');
  ok(await p.locator('#cdo1').count() === 0 && await p.locator('#q1 .cdh').count() === 0, '단답 — 낱말 버튼·초성 힌트 없이 입력칸 그대로');
  ok(/다음 빈칸에 들어갈 말을 쓰시오/.test(await p.textContent('#q1 .stem')) && await p.locator('#q1 .cdq').count() === 0, '문제 글 그대로(빈칸 안내로 바꾸지 않음)');
  await p.fill('#q1 input.tans', '어근'); await p.evaluate(() => pickText(1, '어근')); await p.click('#cdgo1'); await p.waitForTimeout(300);
  { const t = await p.textContent('#cdk1'); ok(/아쉬워요/.test(t) && /정답 어간/.test(t.replace(/\s+/g, ' ')), '단답 — [제출]하면 바로 정답'); }
  ok(await p.locator('#q1 input.tans').evaluate(e => e.readOnly), '정답 본 뒤 잠김');
  await p.click('#cdgo1'); await p.waitForTimeout(100);
  await p.locator('#q2 .lbtns button', { hasText: '주어' }).first().click(); await p.waitForTimeout(300);
  ok(/정답이에요/.test(await p.textContent('#cdk2')) && await p.locator('#q2 .lbtns button:disabled').count() === 3, '말 버튼 — 누르면 바로 정답, 잠김');
  await p.click('#cdgo2'); await p.waitForTimeout(100);
  await p.fill('#q3 input.tans', '어미'); await p.evaluate(() => pickText(3, '어미')); await p.press('#q3 input.tans', 'Enter'); await p.waitForTimeout(300);
  ok(/정답이에요/.test(await p.textContent('#cdk3')), 'Enter 로도 정답 확인');
  await p.click('#cdgo3'); await p.waitForTimeout(100);
  await p.locator('#q4 .ox button').first().click(); await p.waitForTimeout(300);
  ok(/정답이에요/.test(await p.textContent('#cdk4')), 'OX — 바로 정답');
  ok(/맞힌 개수 3 \/ 4/.test(await p.textContent('#cdhd')), '맞힌 개수 3 / 4');
  if (SHOT) await p.screenshot({ path: SHOT + '/card-auto.png' });
  await p.click('#cdgo4'); await p.waitForTimeout(800);
  ok(SUB && SUB.answers[1] === '어근' && SUB.answers[2] === '주어', '제출 본문');
  ok(await p.evaluate(() => RS.card === true && RS.stage === 'done'), '오답하기 없이 끝');
  ok(await p.evaluate(() => !cardAllBlank()), '결과 문구는 빈칸이 아닌 문항(끝까지 풀었어요)');
  ok(!errs.length, '페이지 오류 없음 ' + errs.join(' / '));
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
