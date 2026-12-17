// H WORK 배정하기 — 배정한 뒤 'H WORK 과제 안내' 알림톡 (2026-12-17 원장님 "배정할 때 알림톡을 보낼 수 있게")
// NODE_PATH=$(npm root -g) LC_ALL=C.UTF-8 node tools/assign-alim-e2e.js [캡처 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PORT = 8777, SHOT = process.argv[2] || '';
const LIST = ['wkly shueguk 고1 2호 · DAY01 · 01 문학 복습 빈칸 채우기', 'wkly shueguk 고1 2호 · DAY02 · 01 독서 복습 빈칸 채우기'].map(c => ({ teacher: '이수경', code: c, due: '', closed: false }));
const STU = [
  { name: '박보검', school: '슈국고', grade: '2027 고등 1학년', enrolled: '재원', code: 'K1', phone_student: '010-1111-0001', phone_parent1: '010-2222-0001' },
  { name: '정해인', school: '슈국고', grade: '2027 고등 1학년', enrolled: '재원', code: 'K2', phone_student: '', phone_parent1: '010-2222-0002' },
  { name: '김퇴원', school: '슈국고', grade: '2027 고등 1학년', enrolled: '퇴원', code: 'K3', phone_student: '010-1111-0003' },
  { name: '이고2', school: '슈국고', grade: '2027 고등 2학년', enrolled: '재원', code: 'K4', phone_student: '010-1111-0004' }];
const TPL = '[이수경국어학원] H WORK 과제 안내\n#{학생명} 학생에게 H WORK 과제 안내가 도착했어요.\n\n▶ #{제목}\n\n학생 페이지의 H-work 메뉴에서 과제를 확인하고 제출해 주세요.';
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 900, height: 1000 } });
  const ASG = [], ALIM = [];
  await ctx.route('**/*', rt => { const u = rt.request().url(), m = rt.request().method();
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    if (u.includes('student-picker.js')) return rt.fulfill({ body: 'window.StudentPicker={create:function(){return {reset:function(){},getSelection:function(){return {type:"학년",target:"2027 고등 1학년",summary:"2027 고등 1학년"}}}}};', contentType: 'text/javascript' });
    if (u.includes('action=list')) return rt.fulfill({ json: { ok: true, list: LIST } });
    if (u.includes('action=alimConfig')) return rt.fulfill({ json: { result: 'success', ready: true, templates: { notice_hwork: { ready: true, text: TPL } } } });
    if (u.endsWith('.js') || u.includes('.js?')) return rt.fulfill({ body: '', contentType: 'text/javascript' });
    if (u.includes('/rest/v1/students')) return rt.fulfill({ json: STU });
    if (u.includes('/rest/v1/')) return rt.fulfill({ json: [] });
    if (m === 'POST') { const bd = JSON.parse(rt.request().postData() || '{}');
      if (bd.action === 'addAssignment') { ASG.push(bd); return rt.fulfill({ json: { result: 'success' } }); }
      if (bd.action === 'alimSend') { ALIM.push(bd); return rt.fulfill({ json: { result: 'success', sent: bd.items.map(x => ({ student: x.student, ok: true })) } }); } }
    return rt.fulfill({ json: { ok: true, result: 'success', assignments: [], list: [], students: [] } }); });
  async function run(alim){
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    await p.addInitScript(v => { localStorage.setItem('hw_asg_alim', v); }, alim ? '1' : '0');
    await p.goto('http://localhost:' + PORT + '/hwork_assign.html'); await p.waitForTimeout(800);
    await p.selectOption('#teacherSel', '이수경'); await p.waitForTimeout(300);
    await p.check('#codeList details.cg .gall'); await p.waitForTimeout(100);
    return { p, errs };
  }
  // ① 체크를 끄면 배정만
  let { p, errs } = await run(false);
  ok(!(await p.isChecked('#alimAfter')), '체크 끈 것을 이 기기에 기억');
  await p.click('#assignBtn'); await p.waitForTimeout(1500);
  ok(ASG.length === 2 && await p.locator('#hwa').count() === 0, '체크를 끄면 배정만 하고 알림톡 창 없음');
  await p.close();
  // ② 켜면 배정 뒤 확인 창
  ({ p, errs } = await run(true));
  ok(await p.isChecked('#alimAfter'), '체크 켜짐(기본)');
  ASG.length = 0; await p.click('#assignBtn'); await p.waitForSelector('#hwa .it', { timeout: 8000 }).catch(() => {});
  ok(ASG.length === 2, '과제 2개 배정');
  const t = await p.textContent('#hwa');
  ok(t.includes('H WORK 배정 알림톡 보내기') && t.includes('H WORK 과제 안내'), '창 제목·알림톡 종류 ' + t.slice(0, 60));
  ok(await p.locator('#hwa .it').count() === 2 && t.includes('박보검') && t.includes('정해인') && !t.includes('김퇴원') && !t.includes('이고2'), '배정 대상 재원생만(퇴원·다른 학년 빠짐)');
  ok((await p.textContent('#hwa .pv')).includes('▶ wkly shueguk 고1 2호 · DAY01 · 01 문학 복습 빈칸 채우기 외 1개'), '미리보기 제목 = 첫 과제 외 n개');
  ok(t.includes('학생 연락처가 없') || t.includes('고른 받는 분의 연락처가 없어요'), '학생 번호 없는 학생은 잠김');
  if (SHOT) await p.locator('#hwa .p').screenshot({ path: SHOT + '/assign-alim.png' });
  await p.click('#hwa [data-go]'); await p.waitForTimeout(1200);
  const a = ALIM[0] || { items: [] };
  ok(ALIM.length === 1 && a.kind === 'notice_hwork' && a.items.length === 1 && a.items[0].to === '01011110001' && a.items[0].vars['제목'].includes('외 1개') && a.items[0].vars['접근코드'] === 'K1' && a.items[0].vars['학생명'] === '박보검', 'alimSend 본문(notice_hwork · 제목 · 접근코드)');
  ok(/^HA:슈국고\|\d{4}-\d\d-\d\d\|wkly/.test(a.items[0] && a.items[0].date || ''), '중복 열쇠 = 날짜 + 과제 묶음 ' + (a.items[0] && a.items[0].date));
  ok((await p.textContent('#hwaMsg')).includes('보냄 1통'), '결과 줄');
  ok(!errs.length, '오류 없음 ' + errs.join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
