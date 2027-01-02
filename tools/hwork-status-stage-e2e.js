// H WORK 제출 현황 — 과제 부실 경고 · 면담 대상 알림톡 (2027-01-02 원장님) E2E
// LC_ALL=C.UTF-8 NODE_PATH=$(npm root -g) node tools/hwork-status-stage-e2e.js
// 경고 = 기한 지난 DAY 2개 이상 안 냄 또는 DAY 3개 이상 같은 날 몰아서 냄 · 면담 = 기한 지난 DAY 의 절반 넘게 안 냄
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PORT = 8794;
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
const W = n => 'wkly shueguk 고2 2호 · ' + n, DAYS = ['DAY01 · 01 문학', 'DAY02 · 01 독서', 'DAY03 · 01 문법', 'DAY04 · 01 문학'];
const ASG = DAYS.map((c, i) => ({ seq: i + 1, date: '2026-12-23', item: '이수경 / ' + W(c), type: '학년', target: '2027 고등 2학년', due: '2027-01-06', memo: '' }));
let id = 0; const sub = (name, c, ts) => ({ id: ++id, teacher: '이수경', code: W(c), name, school: '서정고', grade: '고2', got: 5, total: 5, ts, review_at: ts });
const SUBS = [sub('나나', DAYS[0], '2026-12-24 20:00'), sub('나나', DAYS[1], '2026-12-25 20:00')]
  .concat(DAYS.map(c => sub('다다', c, '2026-12-28 21:00')))
  .concat(DAYS.map((c, i) => sub('라라', c, '2026-12-2' + (4 + i) + ' 19:00')));
const S = (name, code) => ({ name, school: '서정고', grade: '2027 고등 2학년', enrolled: '재원', code, phone_student: '010-1000-000' + code.slice(1), phone_parent1: '010-2000-000' + code.slice(1) });
const STU = [S('가가', 'K1'), S('나나', 'K2'), S('다다', 'K3'), S('라라', 'K4')];
const ATT = STU.map((s, i) => ({ id: i + 1, date: '2026-12-23', class_id: 'r1', student: s.name }));
const TPL = '[이수경국어학원] H WORK 과제 미완료 안내\n#{학생명} 학생의 H WORK 과제가 아직 완료되지 않았습니다.\n선생님이 기다리고 있어요.\n\n▶ #{과제}\n\n슈퍼스타 페이지의 H WORK 메뉴에서 과제를 마무리해 주세요.';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 1000 } });
  const errs = []; p.on('pageerror', e => { errs.push(e.message); console.log('ERR', e.message); });
  p.on('dialog', d => d.accept());
  await p.clock.setFixedTime(new Date('2026-12-29T03:00:00Z'));   // 한국 12/29(화) 정오
  await p.addInitScript(() => { localStorage.setItem('shueguk_teacher_session_v2', JSON.stringify({ access_token: 'T', refresh_token: 'R', expires_at: 4e9 })); sessionStorage.setItem('hs_view', JSON.stringify({ view: 'day' })); });
  const posts = [];
  await p.route('**/*', rt => {
    const u = rt.request().url();
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    const off = (new URL(u).searchParams.get('offset') || '0') !== '0';
    if (u.includes('/rest/v1/assignments')) return rt.fulfill({ json: off ? [] : ASG });
    if (u.includes('/rest/v1/hwork_submissions')) return rt.fulfill({ json: off ? [] : SUBS });
    if (u.includes('/rest/v1/students')) return rt.fulfill({ json: off ? [] : STU });
    if (u.includes('/rest/v1/attendance')) return rt.fulfill({ json: off ? [] : ATT });
    if (u.includes('script.google.com')) {
      if (rt.request().method() === 'POST') { const j = JSON.parse(rt.request().postData()); posts.push(j); return rt.fulfill({ json: { result: 'success', sent: j.items.map(x => ({ student: x.student, ok: true })) } }); }
      return rt.fulfill({ json: { result: 'success', ready: true, templates: { hwork_todo: { ready: true, text: TPL } } } });
    }
    if (u.includes('teacher-name.js')) return rt.fulfill({ body: 'window.shuegukTeacherName=()=>Promise.resolve("이수경");', contentType: 'text/javascript' });
    if (u.endsWith('.js') || u.includes('.js?')) return rt.fulfill({ body: '', contentType: 'text/javascript' });
    return rt.fulfill({ json: [] });
  });
  await p.goto('http://localhost:' + PORT + '/hwork_status.html'); await p.waitForSelector('.drow');
  const badge = await p.$$eval('.drow', es => Object.fromEntries(es.map(e => [e.querySelector('.nm').firstChild.textContent, (e.querySelector('.sg') || {}).textContent || ''])));
  ok(badge['가가'] === '면담' && badge['나나'] === '경고' && badge['다다'] === '경고' && badge['라라'] === '', '단계 — 하나도 안 냄=면담 · 2개 밀림=경고 · 하루에 몰아서=경고 · 매일 냄=없음 ' + JSON.stringify(badge));
  ok((await p.textContent('#alimWarn')) === '경고 대상 2명 알림톡' && (await p.textContent('#alimMeet')) === '면담 대상 1명 알림톡', '버튼에 인원');
  await p.click('#alimWarn'); await p.waitForSelector('#hwa .go:not([disabled])');
  let t = await p.textContent('#hwa');
  ok(t.includes('과제 부실 경고 알림톡') && t.includes('경고 대상 2명'), '경고 창');
  ok(t.includes('[과제 부실 경고] 몰아서 하면 학습 효과가 떨어집니다. 사고 근육을 만들기 위해서는 매일 과제를 수행해야 합니다. · 고2 2호 DAY03·DAY04 미제출'), '밀린 학생 문구');
  ok(t.includes('[과제 부실 경고] 몰아서 하면 학습 효과가 떨어집니다. 사고 근육을 만들기 위해서는 매일 과제를 수행해야 합니다. · 고2 2호 12/28 DAY 4개 한꺼번에 제출'), '몰아서 낸 학생 문구');
  ok(await p.isChecked('#hwa input[data-who="학부모1"]') && await p.isChecked('#hwa input[data-who="학생"]'), '받는 분 기본 학생 + 학부모님1');
  await p.click('#hwa .go'); await p.waitForFunction(() => /마쳤습니다/.test(document.getElementById('hwaMsg').textContent));
  const it = posts[0].items;
  ok(posts[0].kind === 'hwork_todo' && it.length === 4 && it.every(x => /^WA:서정고\|고2 2호\|warn$/.test(x.date)), '보내기 — 승인 템플릿 · 한 명 두 통 · 호마다 한 번 열쇠 ' + JSON.stringify(it.map(x => x.date)));
  ok(it.every(x => !/…$/.test(x.vars['과제'])), '문구가 잘리지 않음');
  await p.click('#hwa [data-x]');
  await p.click('#alimMeet'); await p.waitForSelector('#hwa .go:not([disabled])');
  t = await p.textContent('#hwa');
  ok(t.includes('[면담 대상 안내] 더 이상 과제 미제출이 누적되면 선생님과 면담을 진행하여 추가 등원 대상자가 될 수 있습니다. · 고2 2호 DAY01·DAY02·DAY03·DAY04 미제출') && t.includes('면담 대상 1명'), '면담 문구');
  ok(errs.length === 0, '오류 없음');
  console.log('통과 ' + pass + ' · 실패 ' + fail); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
