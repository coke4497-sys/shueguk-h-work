// H WORK 제출 현황 — [받은 요일별] 주간지 DAY 진행 (2026-12-19 원장님) E2E
// LC_ALL=C.UTF-8 NODE_PATH=$(npm root -g) node tools/hwork-status-day-e2e.js [캡처 폴더]
// 받은 날 = 그 호의 주에 실제 출석·지각한 첫 수업일(특강 반 제외) · DAYk 기한 = 받은 날 + k일
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PORT = 8793, SHOT = process.argv[2];
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript' }); r.end(b); }); }).listen(PORT);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
const W = n => 'wkly shueguk 고1 1호 · ' + n;
const ASG = ['DAY01 · 01 문학', 'DAY01 · 02 어휘', 'DAY02 · 01 독서', 'DAY03 · 01 문법'].map((c, i) =>
  ({ seq: i + 1, date: '2026-12-16', item: '이수경 / ' + W(c), type: '학년', target: '2027 고등 1학년', due: '2026-12-30', memo: '' }))
  .concat([{ seq: 9, date: '2026-12-01', item: '이수경 / 옛 과제', type: '전체', target: '', due: '', memo: '' }]);
const sub = (id, name, c, rv) => ({ id, teacher: '이수경', code: W(c), name, school: '화정중', grade: '고1', got: 5, total: rv ? 5 : 6, ts: '2026-12-17 10:00', review_at: null });
const SUBS = [sub(1, '가가', 'DAY01 · 01 문학', true), sub(2, '가가', 'DAY01 · 02 어휘', true), sub(3, '나나', 'DAY01 · 01 문학', false)];
const S = (name, code) => ({ name, school: '화정중', grade: '2027 고등 1학년', enrolled: '재원', code, phone_student: '010-1000-000' + code.slice(1), phone_parent1: '' });
const STU = [S('가가', 'K1'), S('나나', 'K2'), S('다다', 'K3'), S('라라', 'K4'), S('마마A', 'K5')];
const ATT = [
  { id: 1, date: '2026-12-16', class_id: 'r1', student: '가가' }, { id: 2, date: '2026-12-19', class_id: 'r2', student: '가가' },
  { id: 3, date: '2026-12-18', class_id: 'r1', student: '(화정)나나' },
  { id: 4, date: '2026-12-16', class_id: 'r900', student: '라라' },   // 특강 반만 — 미수령
  { id: 5, date: '2026-12-17', class_id: 'r1', student: '마마' },     // 끝 A 없이 적힌 출석 — 마마A 로
  { id: 6, date: '2026-12-10', class_id: 'r1', student: '다다' }];   // 지난주 — 미수령
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 1000 } });
  const errs = []; p.on('pageerror', e => { errs.push(e.message); console.log('ERR', e.message); });
  await p.clock.setFixedTime(new Date('2026-12-19T03:00:00Z'));   // 한국 12/19(토) 정오
  await p.addInitScript(() => { localStorage.setItem('shueguk_teacher_session_v2', JSON.stringify({ access_token: 'T', refresh_token: 'R', expires_at: 4e9 })); });
  let attQ = '';
  await p.route('**/*', rt => {
    const u = rt.request().url();
    if (u.startsWith('http://localhost:' + PORT)) return rt.continue();
    const off = (new URL(u).searchParams.get('offset') || '0') !== '0';
    if (u.includes('/rest/v1/assignments')) return rt.fulfill({ json: off ? [] : ASG });
    if (u.includes('/rest/v1/hwork_submissions')) return rt.fulfill({ json: off ? [] : SUBS });
    if (u.includes('/rest/v1/students')) return rt.fulfill({ json: off ? [] : STU });
    if (u.includes('/rest/v1/attendance')) { attQ = decodeURIComponent(u); return rt.fulfill({ json: off ? [] : ATT }); }
    if (u.includes('/rest/v1/tt_classes')) return rt.fulfill({ json: off ? [] : [{ class_id: 'r900', kind: '특강' }] });
    if (u.includes('teacher-name.js')) return rt.fulfill({ body: 'window.shuegukTeacherName=()=>Promise.resolve("이수경");', contentType: 'text/javascript' });
    if (u.endsWith('.js') || u.includes('.js?')) return rt.fulfill({ body: '', contentType: 'text/javascript' });
    return rt.fulfill({ json: [] });
  });
  await p.goto('http://localhost:' + PORT + '/hwork_status.html'); await p.waitForSelector('#list .row');
  ok(attQ.includes('date=gte.2026-11-07') && attQ.includes('status=in.(출석,지각)'), '출석·지각만 최근 6주 읽음');
  await p.click('#views button[data-v="day"]'); await p.waitForSelector('.drow');
  ok(await p.isVisible('#fIss') && (await p.textContent('#fIss')).includes('정규 1주차 (1호)') && !(await p.isVisible('#fWeek')), '호 고르기 보임 · 주차 숨김');
  ok((await p.textContent('#fTodoL')) === '밀린 학생만', '체크 이름 = 밀린 학생만');
  const grps = await p.$$eval('.dgrp b', e => e.map(x => x.textContent));
  ok(grps.join('|') === '고1 · 12/16 (수) 수령|고1 · 12/17 (목) 수령|고1 · 12/18 (금) 수령|고1 · 미수령 (이번 주 출석 기록 없음)', '요일 묶음 순서 · 미수령은 끝 ' + grps.join('|'));
  const row = async nm => p.$eval('.drow:has(.nm:text-is("' + nm + '"))', e => ({ late: e.classList.contains('late'), cells: [...e.querySelectorAll('.dd')].map(c => c.className.replace('dd ', '')), sum: e.querySelector('.dsum').textContent })).catch(() => null);
  const ga = await p.$eval('.drow', e => ({ nm: e.querySelector('.nm').firstChild.textContent, late: e.classList.contains('late'), cells: [...e.querySelectorAll('.dd')].map(c => c.className.replace('dd ', '')), sum: e.querySelector('.dsum').textContent }));
  ok(ga.nm === '가가' && ga.late && ga.cells.join() === 'rv,late,today' && ga.sum.includes('DAY 1개 밀림'), '12/16 수령: DAY01 오답까지 · DAY02 기한 12/18 지남 · DAY03 오늘 ' + JSON.stringify(ga));
  const ma = await p.$$eval('.drow', es => es.map(e => ({ nm: e.querySelector('.nm').firstChild.textContent, late: e.classList.contains('late'), cells: [...e.querySelectorAll('.dd')].map(c => c.className.replace('dd ', '')) })));
  const by = Object.fromEntries(ma.map(x => [x.nm, x]));
  ok(by['마마A'] && by['마마A'].cells.join() === 'late,today,wait', '12/17 수령(끝 A 없이 적힌 출석도 이음): DAY01 밀림 · DAY02 오늘 · DAY03 기한 전');
  ok(by['나나'] && !by['나나'].late && by['나나'].cells.join() === 'part today,wait,wait', '12/18 수령(앞 괄호 학교 표기): DAY01 단원 1/2 · 오늘');
  ok(by['라라'] && by['다다'] && by['라라'].cells.join() === 'wait,wait,wait', '특강 반만·지난주 출석은 미수령 · 기한 없음');
  ok((await p.textContent('#tiles')).replace(/\s+/g, '').includes('5배정받은학생') && (await p.textContent('#tiles')).replace(/\s+/g, '').includes('3/5받은학생'), '요약 타일 — 5명 중 3명 수령');
  if (SHOT) await p.screenshot({ path: path.join(SHOT, 'status-day.png'), fullPage: true });
  const names = () => p.$$eval('.drow .nm', e => e.map(x => x.firstChild.textContent).sort().join());
  ok((await p.textContent('#tiles')).replace(/\s+/g, '').includes('1밀리지않은학생') && !(await p.textContent('#tiles')).includes('DAY 모두'), '요약 타일 — 밀리지 않은 학생 1명 (DAY 모두 제출 없앰)');
  await p.click('#tiles [data-dt="late"]'); await p.waitForTimeout(80);
  ok((await names()) === '가가,마마A' && await p.isVisible('.dfil') && (await p.getAttribute('#tiles [data-dt="late"]', 'class')).includes('on'), '[밀린 학생] 칸 누르면 그 학생만 · 안내 줄');
  await p.click('#tiles [data-dt="ok"]'); await p.waitForTimeout(80);
  ok((await names()) === '나나', '[밀리지 않은 학생] 칸 — 받았고 밀린 DAY 없는 학생');
  await p.click('#tiles [data-dt="got"]'); await p.waitForTimeout(80);
  ok((await names()) === '가가,나나,마마A', '[받은 학생] 칸 — 미수령 빼고');
  await p.click('#tiles [data-dt="nogot"]'); await p.waitForTimeout(80);
  ok((await names()) === '다다,라라' && (await p.textContent('.dfil')).includes('출석·지각 기록이 없는') && (await p.textContent('#tiles')).replace(/\s+/g, '').includes('2미수령학생'), '[미수령 학생] 칸 — 이번 주 출석 기록 없는 학생');
  await p.click('.dfil [data-dt=""]'); await p.waitForTimeout(80);
  ok((await p.$$('.drow')).length === 5 && !(await p.isVisible('.dfil')), '[전체 보기]로 되돌림');
  await p.check('#fTodo'); await p.waitForTimeout(80);
  ok((await p.$$eval('.drow .nm', e => e.map(x => x.firstChild.textContent))).join() === '가가,마마A', '밀린 학생만');
  await p.click('.dgrp [data-dal]'); await p.waitForSelector('#hwa'); await p.waitForTimeout(80);
  ok((await p.textContent('#hwa')).includes('미제출 1명'), '묶음 [밀린 n명 알림톡] — 기한 지난 DAY 미제출');
  { const t = await p.textContent('#hwa'); console.log('   ', (t.match(/wkly shueguk[^\n]*?미제출/g)||[]).slice(0,3).join(' | '));
    ok(/wkly shueguk 고\d 1호 · DAY\d\d(\(일부\))?(·DAY\d\d(\(일부\))?)* 미제출/.test(t), '알림톡 과제 줄 = 밀린 DAY 미제출 (목록·미리보기)'); }
  await p.click('#hwa [data-x]'); await p.waitForTimeout(80);
  ok((await p.textContent('#alimAll')).includes('미수령 제외'), '받은 요일별에서 [밀린 학생 모두 알림톡 (미수령 제외)] 보임');
  await p.click('#alimAll'); await p.waitForSelector('#hwa'); await p.waitForTimeout(80);
  { const t = await p.textContent('#hwa'); ok(t.includes('미수령 제외') && /DAY\d\d.* 미제출/.test(t), '모두 보내기 — 밀린 학생만 · DAY 미제출 줄'); }
  await p.click('#hwa [data-x]'); await p.waitForTimeout(80);
  await p.uncheck('#fTodo').catch(()=>{}); await p.click('[data-dt="nogot"]'); await p.waitForTimeout(80);
  ok((await p.textContent('#alimAll')).includes('미수령 학생 모두'), '[미수령 학생] 칸을 누르면 버튼이 미수령 학생 모두 알림톡');
  await p.click('#alimAll'); await p.waitForSelector('#hwa'); await p.waitForTimeout(80);
  { const t = await p.textContent('#hwa'); console.log('   ', (t.match(/wkly shueguk[^\n]*?미제출/g)||[]).slice(0,2).join(' | ')); ok(t.includes('미수령 학생 모두') && / 미제출/.test(t), '미수령 학생 알림톡 — 안 낸 DAY 미제출 줄'); }
  await p.click('#hwa [data-x]'); await p.click('[data-dt="nogot"]'); await p.waitForTimeout(80);
  await p.reload(); await p.waitForSelector('.drow');
  ok(await p.isVisible('#fIss'), '새로고침해도 받은 요일별 보기 기억');
  await p.setViewportSize({ width: 390, height: 900 }); await p.waitForTimeout(100);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= 392), '휴대폰 가로 넘침 없음');
  ok(!errs.length, '오류 없음');
  console.log('통과 ' + pass + ' · 실패 ' + fail); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
