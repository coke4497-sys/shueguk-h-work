// H WORK 한 화면 한 문항 빈칸(card) — 2026-12-11 원장님 "화면 하나에 하나의 문항만 띄우고 정답을 입력 · 제출을 누르면 정답이 보입니다 ·
// 정확한 정답을 입력한 개수가 집계되고 오답을 하지는 않아요" (리포트 105)
// LC_ALL=C.UTF-8 NODE_PATH=$(npm root -g) node tools/hwork-card-e2e.js [캡처 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOT = process.argv[2] || '', PORT = 8779;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
const CODE = 'wkly shueguk 고1 1호 · DAY01 · 01 문학 복습 빈칸 채우기';
const ITEMS = { '1': { type: 'text', card: true, sec: '문학 01 · 시적 화자', lab: '1', key: '대리인/대변인' },
                '2': { type: 'text', card: true, sec: '문학 01 · 시적 화자', lab: '2', key: '귀뚜라미' },
                '3': { type: 'text', card: true, sec: '문학 02 · 어조', lab: '1', key: '태도' } };
const QS = { '1': '빈칸 1에 들어갈 말을 쓰시오. <b>[문학 01 · 시적 화자]</b><br>시인이 시 속에 내세운 <u>(　　　)</u>. 사람이 아닌 ( 2 )가 화자가 되기도 한다.', '2': '빈칸 2 · 사람이 아닌 <u>(　　)</u>가 화자', '3': '화자의 <u>(　　)</u>' };
let SUB = null;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const dialogs = []; p.on('dialog', d => { dialogs.push(d.message()); d.accept(); });
  await ctx.route('**/*', rt => { const u = rt.request().url(), body = JSON.parse(rt.request().postData() || '{}').p || {};
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    if (u.includes('/rpc/hwork_list')) return rt.fulfill({ json: { ok: true, list: [{ teacher: '이수경', code: CODE, due: '', closed: false }] } });
    if (u.includes('/rpc/hwork_meta')) return rt.fulfill({ json: { ok: true, meta: { teacher: '이수경', code: CODE, count: 3, schools: ['무원고등학교'], items: ITEMS, due: '', closed: false, bank: true, style: 'real' } } });
    if (u.includes('/rpc/hwork_qs')) return rt.fulfill({ json: { ok: true, items: Object.fromEntries(Object.entries(QS).map(([k, v]) => [k, { html: '<div class="stem">' + v + '</div>' }])), passages: {} } });
    if (u.includes('/rpc/hwork_submit')) { SUB = body; return rt.fulfill({ json: { ok: true, id: 9, key: 'k'.repeat(32), result: { got: 2, total: 3, count: 3,
        detail: { '1': { type: 'text', mine: body.answers[1], ok: true, ans: '대리인/대변인' }, '2': { type: 'text', mine: body.answers[2], ok: false, ans: '' }, '3': { type: 'text', mine: body.answers[3], ok: true, ans: '태도' } } },
        student: { teacher: '이수경', code: CODE, school: body.school, grade: body.grade, name: body.name } } }); }
    if (u.includes('/rpc/hwork_qa_list')) return rt.fulfill({ json: { ok: true, msgs: [] } });
    if (u.includes('/rpc/')) return rt.fulfill({ json: { ok: false } });
    return rt.fulfill({ body: '' }); });
  await p.goto('http://localhost:' + PORT + '/hwork.html'); await p.waitForTimeout(600);
  await p.selectOption('#teacherSel', '이수경'); await p.waitForTimeout(300); await p.selectOption('#codeSel', CODE); await p.waitForTimeout(800);
  await p.selectOption('#schoolSel', { index: 1 }).catch(() => {}); await p.selectOption('#gradeSel', { index: 1 }).catch(() => {}); await p.fill('#name', '박보검');
  await p.click('.dnd-go'); await p.waitForTimeout(200);
  ok(await p.locator('#qwrap.cards').count() === 1, '모든 문항이 card 면 한 문항씩 화면');
  ok(await p.locator('#qwrap .q:visible').count() === 1 && await p.locator('#q1:visible').count() === 1, '한 번에 한 문항만 보임');
  ok(/1 \/ 3/.test(await p.textContent('#cdhd')) && /문학 01 · 시적 화자 · 1번/.test(await p.textContent('#cdhd')), '머리 줄 — 1 / 3 · 절 제목 · 번호');
  ok(await p.locator('#q1 .rq:visible, #q1 .gq:visible').count() === 1 && /시인이 시 속에 내세운/.test(await p.locator('#q1').innerText()), '문제 글(교재 문장)이 보임');
  { const o1 = await p.locator('#cdo1 button').allTextContents(); ok(o1.length === 3 && o1.includes('대리인') && o1.includes('귀뚜라미') && o1.includes('태도') && !o1.includes('대변인'), '낱말 버튼 — 정답 + 다른 빈칸 정답(인정 답 제외)'); }
  ok(await p.locator('#q1 input.tans').isHidden() && await p.locator('#cdgo1').isHidden() && await p.locator('#q1 .cdh').count() === 0, '버튼이 있으면 입력칸·제출·초성 힌트 숨김');
  ok(await p.evaluate(() => { const k = meta.items[3].key; meta.items[3].key = '귀뚜라미 소리'; const o = cardOpts(2); meta.items[3].key = k; return !(o || []).includes('귀뚜라미 소리'); }), '정답으로 쳐지는 낱말(정답을 품은 말)은 오답 버튼에서 뺌');
  ok(JSON.stringify(await p.evaluate(() => cardOpts(1))) === JSON.stringify(await p.evaluate(() => cardOpts(1))), '버튼 순서는 늘 같음');
  await p.evaluate(() => qmodeSet('fast', true)); await p.evaluate(() => { try{ localStorage.setItem('hw_qmode','fast'); }catch(e){} });
  ok(await p.locator('#qmode').isHidden(), '빠른 제출/문제지 입력 알약 숨김');
  await p.evaluate(() => qmodeSet('paper', true));
  ok(await p.locator('#omr').isHidden() && await p.locator('#q1 .qask').isHidden(), '답안표·질문 칸 숨김');
  await p.evaluate(() => cardStem(1));
  if (SHOT) await p.screenshot({ path: SHOT + '/card-q1.png' });
  await p.locator('#cdo1 button', { hasText: '대리인' }).click();
  ok(/정답이에요/.test(await p.textContent('#cdk1')) && /대리인/.test(await p.textContent('#cdk1')) && /인정 답: 대변인/.test(await p.textContent('#cdk1')), '낱말을 누르면 바로 정답');
  ok(await p.evaluate(() => { const b = document.getElementById('cdbt1'); return b.textContent === '대리인' && b.classList.contains('ok'); }), '답을 고르면 보라 빈칸에 정답이 채워짐');
  ok(await p.locator('#cdo1 button.ok').count() === 1 && await p.locator('#cdo1 button:disabled').count() === 3, '정답 버튼 초록 · 모두 잠김');
  ok((await p.textContent('#cdgo1')) === '다음 문항', '버튼이 [다음 문항]으로');
  await p.click('#cdgo1');
  ok(await p.locator('#q2:visible').count() === 1 && /맞힌 개수 1 \/ 1/.test(await p.textContent('#cdhd')), '다음 문항으로 · 맞힌 개수 집계');
  await p.locator('#cdo2 button', { hasText: '태도' }).click();
  ok(/아쉬워요/.test(await p.textContent('#cdk2')) && /내 답 태도/.test(await p.textContent('#cdk2')) && /귀뚜라미/.test(await p.textContent('#cdk2')) && await p.locator('#cdo2 button.ng').count() === 1 && await p.locator('#cdo2 button.ok').count() === 1, '틀린 낱말 — 고른 버튼 분홍 · 정답 초록');
  ok(await p.locator('#cdk2 textarea, #q2 .fixf').count() === 0, '오답하기 칸 없음');
  await p.click('#cdgo2');
  ok(/맞힌 개수 1 \/ 2/.test(await p.textContent('#cdhd')), '틀린 문항도 센 개수에');
  // 이어 풀기 — 이미 푼 문항은 정답이 보인 채, 첫 안 푼 문항부터
  await p.evaluate(() => cardInit());
  ok(await p.evaluate(() => { const st = document.querySelector('#q1 .stem'); return st.querySelector('.cdq').textContent.includes('시적 화자') && !!st.querySelector('.cdp .bt') && st.querySelector('.cdp .bo').textContent === '( 2 )' && !st.textContent.includes('빈칸 1에'); }), '문제 글: 짧은 안내 + 지문 상자 + 보라 빈칸 + 흐린 다른 빈칸');
  ok(await p.locator('#q3:visible').count() === 1 && /정답이에요/.test(await p.evaluate(() => document.getElementById('cdk1').textContent)), '다시 그려도 푼 문항은 그대로 · 안 푼 문항부터');
  await p.locator('#cdo3 button', { hasText: '태도' }).click();
  ok((await p.textContent('#cdgo3')) === '모두 제출하고 맞힌 개수 보기', '마지막 문항 버튼');
  if (SHOT) await p.screenshot({ path: SHOT + '/card-q.png' });
  await p.click('#cdgo3'); await p.waitForTimeout(800);
  ok(SUB && SUB.answers[1] === '대리인' && SUB.answers[2] === '태도' && SUB.answers[3] === '태도', '제출 본문 — 문항마다 입력한 답');
  ok(await p.locator('#report').isVisible() && /2/.test(await p.textContent('#report')), '결과 화면 — 맞힌 개수');
  ok(await p.locator('#report .fixf, #report [id^="fixBtn"]').count() === 0, '결과 화면에도 오답하기 없음');
  ok(await p.evaluate(() => RS.card === true && RS.stage === 'done'), '끝낸 과제로 침');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= 391), '휴대폰 가로 넘침 없음');
  if (SHOT) await p.screenshot({ path: SHOT + '/card-result.png', fullPage: true });
  ok(!errs.length, '페이지 오류 없음 ' + errs.join(' / '));
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
