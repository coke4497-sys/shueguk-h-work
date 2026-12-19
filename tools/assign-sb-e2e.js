// H WORK 배정하기 — 처음 읽기를 수파베이스 미러에서 (2026-12-19 원장님 "오늘밤 9시에 수파베이스로 옮기자")
// NODE_PATH=$(npm root -g) LC_ALL=C.UTF-8 node tools/assign-sb-e2e.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PORT = 8779;
const HW = [{ teacher: '이수경', code: '과제 A', due: '2026-12-01' }, { teacher: '이수경', code: '과제 B', due: '' }, { teacher: '김현지', code: '과제 C', due: '' }];
const STU = [{ name: '박보검', school: '슈국고', grade: '2027 고등 1학년', teacher: '이수경', enrolled: '재원' },
             { name: '퇴원생', school: '슈국고', grade: '2027 고등 1학년', teacher: '', enrolled: '퇴원' }];
let ASG = [{ seq: 12, date: '2026-12-10', tool: 'H WORK', item: '이수경 / 과제 A', type: '개인', target: '박보검', due: '2026-12-30', memo: '메모' }];
const SUB = [{ ts: '2026-12-11 10:00', teacher: '이수경', code: '과제 A', school: '슈국고', grade: '고1', name: '박보검', got: 9, total: 10 }];
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const gas = [], sbq = [], posts = []; let sbDown = false;
  await ctx.route('**/*', rt => { const req = rt.request(), u = req.url();
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    if (u.includes('student-picker.js')) return rt.fulfill({ body: 'window.StudentPicker={create:function(){return {reset:function(){},getSelection:function(){return null}}}};', contentType: 'text/javascript' });
    if (u.endsWith('.js') || u.includes('.js?')) return rt.fulfill({ body: '', contentType: 'text/javascript' });
    if (u.includes('/rest/v1/')) {
      sbq.push(decodeURIComponent(u));
      if (sbDown && req.method() === 'GET') return rt.fulfill({ status: 500, json: {} });
      if (req.method() !== 'GET') return rt.fulfill({ status: 204, body: '' });
      if (u.includes('/hwork_homeworks')) return rt.fulfill({ json: HW });
      if (u.includes('/students')) return rt.fulfill({ json: STU });
      if (u.includes('/assignments')) return rt.fulfill({ json: ASG });
      if (u.includes('/hwork_submissions')) return rt.fulfill({ json: SUB });
      return rt.fulfill({ json: [] });
    }
    if (req.method() === 'POST') { posts.push(JSON.parse(req.postData() || '{}')); return rt.fulfill({ json: { result: 'success', ok: true } }); }
    if (u.includes('script.google.com')) gas.push(u);
    if (u.includes('action=assignList')) return rt.fulfill({ json: { result: 'success', assignments: [{ rowIndex: 15, date: '2026-12-10', tool: 'H WORK', item: '이수경 / 과제 A', type: '개인', target: '박보검', due: '2026-12-30', memo: '메모' }] } });
    if (u.includes('action=list')) return rt.fulfill({ json: { ok: true, list: HW.map(h => ({ teacher: h.teacher, code: h.code, due: h.due, closed: false })) } });
    if (u.includes('action=roster')) return rt.fulfill({ json: { result: 'success', students: [{ name: '옛명단', school: 'x', grade: 'y', teacher: '' }] } });
    return rt.fulfill({ json: { ok: true, list: [] } }); });
  await p.goto('http://localhost:' + PORT + '/hwork_assign.html'); await p.waitForTimeout(800);
  ok(gas.length === 0, '처음 열 때 앱스스크립트 조회 없음 ' + gas.join(' '));
  ok(await p.$$eval('#teacherSel option', x => x.map(o => o.value).join(',')) === ',이수경,김현지', '강사 목록 = 수파베이스 과제');
  ok(await p.evaluate(() => ROSTER.length === 1 && ROSTER[0].name === '박보검'), '명단 = 재원생만(퇴원 뺌)');
  ok(await p.evaluate(() => HW[0].closed === true && HW[1].closed === false), '마감 지난 과제 closed');
  const man = await p.textContent('#hwManageBody');
  ok(man.includes('배정 1건 · 제출 1건'), '과제 관리 — 배정·제출 수 ' + man.slice(0, 80));
  ok(!sbq.some(q => q.includes('/assignments') && !q.includes('select=')), '읽기만 했으면 배정 미러를 다시 쓰지 않음');
  await p.selectOption('#teacherSel', '이수경'); await p.waitForTimeout(200);
  await p.evaluate(() => { PICKED = { '과제 A': true }; drawCodes(); afterSelect(); }); await p.waitForTimeout(500);
  const al = await p.textContent('#assignList');
  ok(al.includes('박보검') && al.includes('메모'), '배정 내역 = 미러 ' + al.slice(0, 60));
  ok(gas.length === 0, '배정 내역도 앱스스크립트 없이');
  await p.click('#statusBtn').catch(() => {}); await p.waitForTimeout(500);
  const st = await p.textContent('#statusBody');
  ok(/제출/.test(st) && st.includes('9/10'), '제출 현황 = 미러 제출 ' + st.slice(0, 60));
  ok(sbq.some(q => q.includes('/hwork_submissions') && q.includes('code=eq.과제 A')), '제출 현황은 그 과제만 읽음');
  p.on('dialog', d => d.accept());
  await p.click('#assignList .a-del'); await p.waitForTimeout(600);
  const del = posts.find(x => x.action === 'deleteAssignment');
  ok(del && del.rowIndex === 15, '삭제는 시트의 지금 행 번호로(미러 12 → 시트 15) ' + JSON.stringify(del));
  // 수파베이스가 안 되면 옛 경로
  sbDown = true; gas.length = 0;
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push(e.message));
  await p2.goto('http://localhost:' + PORT + '/hwork_assign.html'); await p2.waitForTimeout(900);
  ok(gas.some(u => u.includes('action=list')) && gas.some(u => u.includes('action=roster')), '수파베이스 오류 → 앱스스크립트로');
  ok(await p2.evaluate(() => ROSTER[0] && ROSTER[0].name === '옛명단'), '폴백 명단');
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
