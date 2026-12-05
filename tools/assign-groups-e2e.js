// H WORK 배정하기 — 과제 목록 묶음별 접기(2026-12-03 원장님 "목록을 찾기가 어렵네요")
// NODE_PATH=$(npm root -g) LC_ALL=C.UTF-8 node tools/assign-groups-e2e.js [과제목록.json] [캡처 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), fs_hwt = require('fs').readFileSync(require('path').join(__dirname, '..', 'hw-teacher.js'), 'utf8'), PORT = 8776, SHOT = process.argv[3] || '';
const LIST = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : [
  'Shuefit 문법: 음운 기본 (10)', 'Shuefit 문법: 국어사 심화 03 (25)', 'Shuefit 문법: 국어사 실력 02 (22)',
  'SHUEGUK REAL 내신 기출 문장 1권(기본·실력) 01 문장 성분 · 기본', 'SHUEGUK REAL 내신 기출 문장 1권(기본·실력) 01 문장 성분 · 실력',
  'Shuefit 독서: 진화론도 진화한다 · 01 원 기출 (6)', 'Shuefit 독서: 진화론도 진화한다 · 07 키워드 빈칸 기본 (20)',
  '[모의 기말] 백양고2 독서와 작문 · 1회 (24)', '[모의 기말] 백양고2 독서와 작문 · 2회 (26)', '혼자 과제', '또 혼자',
  'wkly shueguk 고3 1호 · DAY01 · 01 어휘 1주차', 'wkly shueguk 고3 1호 · DAY02 · 01 날개 또는 수갑'].map(c => ({ teacher: '이수경', code: c, due: '', closed: false }));
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 900, height: 1000 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await ctx.route('**/*', rt => { const u = rt.request().url();
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    if (u.includes('student-picker.js')) return rt.fulfill({ body: 'window.StudentPicker={create:function(){return {reset:function(){},getSelection:function(){return null}}}};', contentType: 'text/javascript' });
    if (u.includes('action=list')) return rt.fulfill({ json: { ok: true, list: LIST } });
    if (u.endsWith('.js') || u.includes('.js?')) return rt.fulfill({ body: '', contentType: 'text/javascript' });
    if (u.includes('/rest/v1/')) return rt.fulfill({ json: [] });
    return rt.fulfill({ json: { ok: true, result: 'success', assignments: [], list: [] } }); });
  await p.goto('http://localhost:' + PORT + '/hwork_assign.html'); await p.waitForTimeout(800);
  await p.selectOption('#teacherSel', '이수경'); await p.waitForTimeout(300);
  const gs = await p.$$eval('#codeList details.cg summary span:not(.gn)', x => x.map(e => e.textContent));
  console.log(gs.slice(0, 40).join('\n'));
  ok(gs.length > 1 && gs.length < LIST.length, '묶음 ' + gs.length + '개 (과제 ' + LIST.length + '개)');
  ok(await p.$$eval('#codeList details.cg[open]', x => x.length) === 0, '처음엔 모두 접힘');
  if (!process.argv[2]) {
    ok(gs[0] === 'wkly shueguk 고3 1호', '최근 묶음(주간지)이 맨 위');
    ok(gs.includes('Shuefit 문법: 국어사') && gs.includes('SHUEGUK REAL 내신 기출 문장 1권(기본·실력)') && gs.includes('Shuefit 독서: 진화론도 진화한다') && gs.includes('그 밖의 과제'), '단원·권·지문·그 밖 묶음');
    await p.click('#codeList details.cg[data-g="Shuefit 문법: 국어사"] summary span');
    ok(await p.$$eval('#codeList details.cg[data-g="Shuefit 문법: 국어사"] label.ci', x => x.length) === 2, '묶음을 열면 과제 2개');
    await p.check('#codeList details.cg[data-g="wkly shueguk 고3 1호"] .gall'); await p.waitForTimeout(100);
    ok((await p.textContent('#clCount')).includes('2개'), '묶음 모두 선택 → 과제 2개 선택 ' + await p.textContent('#clCount'));
    ok(await p.$$eval('#codeList details.cg[data-g="wkly shueguk 고3 1호"] label.ci input:checked', x => x.length) === 2, '묶음 안 두 과제 체크');
    await p.fill('#codeFind', '날개'); await p.waitForTimeout(100);
    ok(await p.$$eval('#codeList details.cg[open] label.ci', x => x.length) === 1, '찾으면 맞는 묶음이 펼쳐짐');
  }
  if (!process.argv[2]) {   // 2026-12-05 주간지는 그 학년 선생님도 — 고3 담당 배선주 선생님 카드로 열면 이수경 선생님의 고3 주간지가 보이고 미리보기·배정은 출제한 선생님 이름으로
    const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push(e.message));
    await p2.addInitScript(() => { window.__hwtSrc = 1; });
    await p2.route('**/hw-teacher.js*', rt => rt.fulfill({ body: fs_hwt, contentType: 'text/javascript' }));
    await p2.goto('http://localhost:' + PORT + '/hwork_assign.html?t=' + encodeURIComponent('배선주')); await p2.waitForTimeout(900);
    const g2 = await p2.$$eval('#codeList details.cg summary span:not(.gn)', x => x.map(e => e.textContent));
    ok(g2.length === 1 && g2[0] === 'wkly shueguk 고3 1호', '배선주 선생님 — 이수경 선생님 고3 주간지만 보임 ' + g2.join(','));
    const pv = await p2.$$eval('#codeList a.pv', x => x.map(a => a.getAttribute('href')));
    ok(pv.length === 2 && pv.every(h => h.includes('t=' + encodeURIComponent('이수경'))), '미리보기 링크는 출제한 선생님(이수경)으로');
    await p2.check('#codeList details.cg .gall');
    ok(await p2.evaluate(() => curItems().every(x => x.teacher === '이수경' && x.key.indexOf('이수경 / ') === 0)), '배정 항목도 이수경 / 과제');
    await p2.close();
  }
  if (SHOT) { await p.fill('#codeFind', ''); await p.locator('.card').first().screenshot({ path: SHOT + '/assign-groups.png' }); }
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
