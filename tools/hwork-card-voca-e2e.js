// H WORK 한 화면 한 문항 빈칸(card) — 2026-12-11 원장님 "화면 하나에 하나의 문항만 띄우고 정답을 입력 · 제출을 누르면 정답이 보입니다 ·
// 정확한 정답을 입력한 개수가 집계되고 오답을 하지는 않아요" (리포트 105)
// LC_ALL=C.UTF-8 NODE_PATH=$(npm root -g) node tools/hwork-card-e2e.js [캡처 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOT = process.argv[2] || '', PORT = 8781;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
const CODE = 'wkly shueguk 고1 1호 · DAY01 · 03 어휘 1주차';
const ITEMS = { '1': { type: 'choice5', card: true, key: '3', ex: '‘간과’는 큰 관심 없이 대강 보아 넘김을 뜻합니다.' },
                '2': { type: 'ox', card: true, key: 'X', ex: '‘두루뭉술’이 바른 표기입니다.' },
                '3': { type: 'text', card: true, key: '기우', btns: ['기우', '기세', '기량'] },
                '4': { type: 'text', card: true, key: '타산지석' } };
const QS = { '1': '‘간과’의 뜻으로 알맞은 것은?', '2': '‘두리뭉실’은 바른 표기이다.', '3': '쓸데없는 걱정을 뜻하는 말은?', '4': '<small>09~11 제시된 초성을 참고하여 다음 뜻에 해당하는 한자 성어를 쓰시오.</small><br><b>[ㅌㅅㅈㅅ]</b> 다른 사람의 하찮은 언행도 자기를 닦는 데 도움이 된다는 말.' };
// 네 번째 단답(타산지석)과 같은 다른 단답 답이 있어 낱말 버튼 후보가 생기게
ITEMS['5'] = { type: 'text', card: true, key: '역지사지' }; QS['5'] = '처지를 바꾸어 생각함을 이르는 말은?';
let SUB = null;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  await ctx.route('**/*', rt => { const u = rt.request().url(), body = JSON.parse(rt.request().postData() || '{}').p || {};
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    if (u.includes('/rpc/hwork_list')) return rt.fulfill({ json: { ok: true, list: [{ teacher: '이수경', code: CODE, due: '', closed: false }] } });
    if (u.includes('/rpc/hwork_meta')) return rt.fulfill({ json: { ok: true, meta: { teacher: '이수경', code: CODE, count: 5, schools: ['무원고등학교'], items: ITEMS, due: '', closed: false, bank: true, style: 'real' } } });
    if (u.includes('/rpc/hwork_qs')) return rt.fulfill({ json: { ok: true, items: Object.fromEntries(Object.entries(QS).map(([k, v]) => [k, { html: '<div class="rq"><div class="stem">' + v + '</div></div>' }])), passages: {} } });
    if (u.includes('/rpc/hwork_submit')) { SUB = body; return rt.fulfill({ json: { ok: true, id: 9, key: 'k'.repeat(32), result: { got: 3, total: 4, count: 4,
        detail: { '1': { type: 'choice5', mine: '3', ok: true, ans: '3' }, '2': { type: 'ox', mine: 'O', ok: false, ans: '' }, '3': { type: 'text', mine: '기우', ok: true, ans: '기우' }, '4': { type: 'text', mine: '타산지석', ok: true, ans: '타산지석' }, '5': { type: 'text', mine: '역지사지', ok: true, ans: '역지사지' } } },
        student: { teacher: '이수경', code: CODE, school: body.school, grade: body.grade, name: body.name } } }); }
    if (u.includes('/rpc/')) return rt.fulfill({ json: { ok: false } });
    return rt.fulfill({ body: '' }); });
  await p.goto('http://localhost:' + PORT + '/hwork.html'); await p.waitForTimeout(600);
  await p.selectOption('#teacherSel', '이수경'); await p.waitForTimeout(300); await p.selectOption('#codeSel', CODE); await p.waitForTimeout(800);
  await p.selectOption('#schoolSel', { index: 1 }).catch(() => {}); await p.selectOption('#gradeSel', { index: 1 }).catch(() => {}); await p.fill('#name', '박보검');
  await p.click('.dnd-go'); await p.waitForTimeout(200);
  ok(await p.locator('#qwrap.cards').count() === 1 && await p.locator('#q1:visible').count() === 1 && await p.locator('#q2:visible').count() === 0, '어휘도 한 문항씩');
  await p.locator('#q1 .choices button').nth(2).click(); await p.waitForTimeout(300);
  { const t = await p.textContent('#cdk1'); ok(/정답이에요/.test(t) && /③/.test(t) && /간과/.test(t), '5지선다 — 누르면 바로 정답·해설'); }
  ok(await p.locator('#q1 .choices button:disabled').count() === 5 && await p.locator('#q1 .choices button.cdok').count() === 1, '고른 뒤 잠김 · 정답 칸 표시');
  await p.click('#cdgo1'); await p.waitForTimeout(100);
  await p.locator('#q2 .ox button').first().click(); await p.waitForTimeout(300);
  { const t = await p.textContent('#cdk2'); ok(/아쉬워요/.test(t) && /정답 X/.test(t.replace(/\s+/g, ' ')) && /두루뭉술/.test(t), 'OX — 틀리면 바로 아쉬워요 · 정답 X · 해설'); }
  ok(await p.locator('#q2 .ox button.cdng').count() === 1 && await p.locator('#q2 .ox button.cdok').count() === 1, 'OX 고른 오답·정답 표시');
  await p.click('#cdgo2'); await p.waitForTimeout(100);
  await p.locator('#q3 .lbtns button', { hasText: '기우' }).click(); await p.waitForTimeout(300);
  ok(/정답이에요/.test(await p.textContent('#cdk3')) && await p.locator('#q3 .lbtns button:disabled').count() === 3, '말 버튼 — 누르면 바로 정답, 잠김');
  await p.click('#cdgo3'); await p.waitForTimeout(100);
  ok(await p.locator('#cdo4 button').count() === 0 && await p.locator('#q4 input.tans').isVisible() && await p.locator('#cdgo4').isVisible(), '초성 문항 — 낱말 버튼 없이 입력칸·[제출]만 (2026-12-12)');
  ok(await p.locator('#q4 .cdh').count() === 0 && /09~11 제시된 초성/.test(await p.textContent('#q4 .stem')) && /ㅌㅅㅈㅅ/.test(await p.textContent('#q4 .stem')), '초성 문항 — 문제 글 그대로 · 초성 힌트 줄 겹치지 않음');
  ok(await p.evaluate(() => { const o = cardOpts(5); return !!o && o.includes('타산지석'); }), '초성 아닌 단답은 종전대로 낱말 버튼');
  await p.fill('#q4 input.tans', '타산지석'); await p.evaluate(() => pickText(4, '타산지석')); await p.click('#cdgo4'); await p.waitForTimeout(300);
  ok(/정답이에요/.test(await p.textContent('#cdk4')), '입력 문항 — [제출]로 정답 확인');
  ok(/맞힌 개수 3 \/ 4/.test(await p.textContent('#cdhd')), '맞힌 개수 3 / 4');
  await p.click('#cdgo4'); await p.waitForTimeout(100); await p.locator('#cdo5 button', { hasText: '역지사지' }).click(); await p.waitForTimeout(300);
  if (SHOT) await p.screenshot({ path: SHOT + '/card-voca.png' });
  await p.click('#cdgo5'); await p.waitForTimeout(800);
  ok(SUB && String(SUB.answers[1]) === '3' && SUB.answers[2] === 'O' && SUB.answers[3] === '기우', '제출 본문');
    ok(await p.evaluate(() => RS.card === true && RS.stage === 'done'), '오답하기 없이 끝');
  ok(!errs.length, '페이지 오류 없음 ' + errs.join(' / '));
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
