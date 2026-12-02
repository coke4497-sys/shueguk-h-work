// 선생님 미리보기(hwork.html?preview=1) · 배정하기 목록 [미리보기] 링크 검사 — 가짜 수파베이스
// NODE_PATH=$(npm root -g) LC_ALL=C.UTF-8 node tools/hwork-preview-e2e.js [캡처 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), SHOT = process.argv[2] || '';
let ok = 0, bad = 0;
function t(n, c, x) { if (c) ok++; else { bad++; console.log('  실패:', n, x === undefined ? '' : x); } }
const CODE = '가상 과제 · 01 테스트', T = '이선생';
const ITEMS = { 1: { type: 'choice5', ans: '3,4' }, 2: { type: 'ox', ans: 'X' }, 3: { type: 'text', ans: '기여', btns: ['단절', '기여'] }, 4: { type: 'essay', ans: '예시 답 글' },
  5: { type: 'text', ans: '[명 조]주 [동]서', grid: { lines: [[{ w: ['아기', '가'], e: 1 }, { w: ['웃는다'], e: 1 }]], P: [['명', '명사'], ['조', '조사'], ['동', '동사']], S: [['주', '주어'], ['서', '서술어']] } } };
const PORT = 8793;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.css') ? 'text/css' : 'text/javascript' }); r.end(b); }); }).listen(PORT);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 420, height: 900 } });
  const writes = [], errs = [];
  let login = true;
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('nolog')) localStorage.setItem('shueguk_teacher_session_v2', JSON.stringify({ access_token: 'tok', refresh_token: 'R', expires_at: Math.floor(Date.now() / 1000) + 3600 })); });
  await ctx.route('**/*', rt => { const u = rt.request().url(), m = rt.request().method();
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    if (/fonts\.g/.test(u)) return rt.fulfill({ body: '' });
    if (u.includes('/rpc/hwork_list')) return rt.fulfill({ json: { ok: true, list: [{ teacher: T, code: CODE, due: '2026-12-01', closed: true }] } });
    if (u.includes('/rpc/hwork_meta')) return rt.fulfill({ json: { ok: true, meta: { teacher: T, code: CODE, count: 5, schools: ['화정고'], closed: true, due: '2026-12-01',
      items: Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([x]) => x !== 'ans'))])) } } });
    if (u.includes('/rest/v1/hwork_homeworks')) { const h = rt.request().headers().authorization || ''; return /Bearer tok/.test(h) ? rt.fulfill({ json: [{ data: { items: ITEMS } }] }) : rt.fulfill({ status: 401, json: {} }); }
    if (u.includes('/rest/v1/hwork_src_items')) return rt.fulfill({ json: [{ no: 2, expl: '해설 이', wrong: '' }] });
    if (/\/rpc\//.test(u) || m !== 'GET') { writes.push(u); return rt.fulfill({ json: { ok: false } }); }
    return rt.fulfill({ json: [] }); });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/hwork.html?preview=1&t=${encodeURIComponent(T)}&c=${encodeURIComponent(CODE)}`);
  await p.waitForSelector('.pvans');
  const R = await p.evaluate(() => ({ title: document.querySelector('.title-bar').textContent, foot: getComputedStyle(document.getElementById('footer')).display,
    n: document.querySelectorAll('.pvans').length, a: [...document.querySelectorAll('.pvans')].map(e => e.textContent), ok: document.querySelectorAll('.pvok').length,
    dnd: document.getElementById('dndBox').style.display, q: getComputedStyle(document.getElementById('qwrap')).display, pick: getComputedStyle(document.getElementById('pickBox')).display }));
  t('제목·제출 숨김·이름 칸 없음·방해 금지 건너뜀', R.title === '선생님 미리보기' && R.foot === 'none' && R.pick === 'none' && R.dnd === 'none' && R.q !== 'none', R);
  t('마감한 과제도 열림 · 5문항 정답', R.n === 5, R.a);
  t('복수 정답 ③, ④', /③, ④ \(둘 다 정답\)/.test(R.a[0]), R.a[0]);
  t('OX X + 해설', /정답X/.test(R.a[1]) && /해설 보기/.test(R.a[1]), R.a[1]);
  t('예시 답', /예시 답예시 답 글/.test(R.a[3]), R.a[3]);
  t('칸 채우기 = 품사·성분 풀이', /아기 가 — 명사 · 조사 \/ 주어/.test(R.a[4]) && /웃는다 — 동사 \/ 서술어/.test(R.a[4]), R.a[4]);
  t('정답 버튼 표시(③④·X·기여)', R.ok === 4, R.ok);
  await p.click('#q1 .choices button:nth-child(2)');
  const NL = await p.evaluate(() => ({ dots: document.querySelectorAll('#nlDots i').length, on: document.querySelectorAll('#nlDots i.on').length, sk: document.getElementById('nlSk').style.left, fill: document.getElementById('nlFill').style.width }));
  t('답안 작성 현황 수직선 — 눈금 5 · 답한 1 · 슈콩이 20%', NL.dots === 5 && NL.on === 1 && NL.sk === '20%' && NL.fill === '20%', NL);
  t('미리보기에서 답 눌러 보기', await p.$eval('#q1 .choices button:nth-child(2)', e => e.classList.contains('sel')));
  await p.click('#pvtog');
  t('정답 숨기기', await p.$eval('.pvans', e => getComputedStyle(e).display) === 'none' && await p.$eval('#pvtog', e => e.textContent) === '정답 보이기');
  t('아무것도 쓰지 않음', writes.length === 0 && await p.evaluate(() => !localStorage.getItem('hw_draft_v1')), writes);
  if (SHOT) { await p.click('#pvtog'); await p.screenshot({ path: path.join(SHOT, 'hwork-preview.png'), fullPage: true }); }
  // 로그인 없음 → 정답 대신 로그인 안내
  const p2 = await ctx.newPage(); await p2.addInitScript(() => { sessionStorage.setItem('nolog', '1'); localStorage.removeItem('shueguk_teacher_session_v2'); });
  await p2.goto(`http://localhost:${PORT}/hwork.html?preview=1&t=${encodeURIComponent(T)}&c=${encodeURIComponent(CODE)}`);
  await p2.waitForSelector('#pvmsg a');
  t('로그인 없으면 안내 · 정답 없음', await p2.$$eval('.pvans', x => x.length) === 0 && /로그인/.test(await p2.textContent('#pvmsg')));
  // 출제 전 미리보기(localStorage)
  const p3 = await ctx.newPage(); p3.on('pageerror', e => errs.push(e.message));
  await p3.goto(`http://localhost:${PORT}/hwork.html?preview=local`);
  t('출제 전 미리보기 — 문항이 없으면 안내', /미리볼 문항이 없습니다/.test(await p3.textContent('#topErr')));
  await p3.goto(`http://localhost:${PORT}/hwork.html?preview=local&s=12345`); await p3.waitForTimeout(9000);
  t('출제 전 미리보기 — 문항이 안 오면 8초 뒤 앱 밖 창 안내', /따로 열린 창/.test(await p3.textContent('#topErr')));
  await p3.goto(`http://localhost:${PORT}/hwork.html?preview=local`);
  await p3.evaluate(() => localStorage.setItem('hw_preview_v1', JSON.stringify({ teacher: '이선생', units: [
    { code: 'wk · DAY02 · 01 시', label: 'DAY02 · 01 시', passages: { 'p1': '<p>지문 본문</p>' }, rows: [{ item: { type: 'ox', ans: 'O' }, html: '<div>문항 일</div>', pid: 'p1', expl: '해설 일' }, { item: { type: 'choice5', ans: '2' }, html: '<div>문항 이</div>', pid: 'p1' }] },
    { code: 'wk · DAY02 · 02 독서', label: 'DAY02 · 02 독서', passages: {}, rows: [{ item: { type: 'text', ans: '기여', btns: ['기여', '단절'] }, html: '<div>문항 삼</div>', pid: '' }] }] })));
  await p3.reload(); await p3.waitForSelector('.pvans');
  t('출제 전 미리보기 — DAY 알약 1 · 단원 알약 2 · 지문·정답', await p3.$$eval('.pvday', x => x.length) === 1 && await p3.$$eval('.pvlist a', x => x.length) === 2 && /^01시2문항$/.test(await p3.textContent('.pvlist a')) && /지문 본문/.test(await p3.textContent('#qwrap')) && await p3.$$eval('.pvans', x => x.length) === 2);
  await p3.click('.pvlist a:nth-of-type(2)'); await p3.waitForSelector('.pvans');
  t('둘째 단원 · 버튼 정답 표시', await p3.$$eval('.pvans', x => x.length) === 1 && await p3.$$eval('.pvok', x => x.length) === 1);
  // 배정하기 목록 링크 — 함수만 떼어 확인
  const as = fs.readFileSync(path.join(ROOT, 'hwork_assign.html'), 'utf8');
  t('배정하기 목록에 [미리보기] 링크(preview=1·t·c·새 탭)', /hwork\.html\?preview=1&t='\+encodeURIComponent\(document\.getElementById\('teacherSel'\)\.value\)\+'&c='\+encodeURIComponent\(c\)/.test(as) && /a class="pv"[^>]*target="_blank"/.test(as));
  t('화면 오류 없음', errs.length === 0, errs);
  console.log(`hwork-preview-e2e: ${ok} 통과 / ${bad} 실패`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
