// 문항 은행(슈핏 문법) 과제 — 학생 문제 화면과 질문 대화(hwork.html) · 선생님 채점 결과 화면(hwork_result.html) E2E. 출제·인쇄는 허브 tools/shufit-e2e.js
// LC_ALL=C.UTF-8 NODE_PATH=$(npm root -g) node tools/bank-e2e.js [캡처 폴더]
// 가짜 수파베이스(표·함수)로 돈다. 실제 문항(저작권 자료)은 저장소에 없으므로 기본은 가짜 문항 4개,
// GBANK_JSON=<tools/gbank_load.py build 결과> 를 주면 그 문항으로 출제 화면을 그려 캡처한다.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SHOT = process.argv[2] || '';
const PORT = 8772;
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : (f.endsWith('.css') ? 'text/css' : 'application/octet-stream') }); r.end(b); });
}).listen(PORT);
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'OK ' : 'FAIL ') + m); };
const U = 'http://localhost:' + PORT + '/';

const ch = (ans) => '<div class="ch">' + [1, 2, 3, 4, 5].map(n => `<div class="c"><span class="cn" data-d="${n}">${'①②③④⑤'[n - 1]}</span><span class="ct">선지 ${n}</span></div>`).join('') + '</div>';
let ITEMS = [
  { id: 101, area: '음운', lvl: '심화', src: '2026 사설 1회 · 고3', kind: '사설', year: '2026', pid: 'p7', ord: 1, html: '<div class="qh"><div class="stem">지문 세트 첫 문항 반모음</div></div>' + ch(), ans: 2, good: '해설 일', bad: ['① 오답 일'], plain: '지문 세트 첫 문항 반모음' },
  { id: 102, area: '음운', lvl: '심화', src: '2026 사설 1회 · 고3', kind: '사설', year: '2026', pid: 'p7', ord: 2, html: '<div class="qh"><div class="stem">지문 세트 둘째 문항</div></div>' + ch(), ans: 4, good: '해설 이', bad: [], plain: '지문 세트 둘째 문항' },
  { id: 103, area: '음운', lvl: '기본', src: '2026학년도 3월 교육청 · 고1', kind: '교육청', year: '2026', pid: '', ord: 3, html: '<div class="qh"><div class="stem">혼자 문항 셋</div></div>' + ch(), ans: 1, good: '해설 삼', bad: [], plain: '혼자 문항 셋' },
  { id: 104, area: '품사', lvl: '실력', src: '2026학년도 6월 평가원 · 고3', kind: '평가원', year: '2026', pid: '', ord: 4, html: '<div class="qh"><div class="stem">품사 문항 넷</div></div>' + ch(), ans: 5, good: '해설 사', bad: [], plain: '품사 문항 넷' },
];
let PAS = [{ pid: 'p7', html: '<p class="pp">지문 본문 글입니다.</p>' }];
if (process.env.GBANK_JSON) { const d = JSON.parse(fs.readFileSync(process.env.GBANK_JSON, 'utf8')); ITEMS = d.items; PAS = d.passages; }
const REAL = !!process.env.GBANK_JSON;

let RS_MODE = false;   // 068 — 이미 낸 교재 과제(SHUEGUK REAL) 원문 잇기
const RQ = n => `<div class="qh"><div class="stem">교재 문항 ${n}</div></div><div class="qb"><div class="bogi"><div class="bl">보기</div><div class="cp">㉠ 보기 글</div></div>` + [1, 2, 3, 4, 5].map(k => `<div class="ch"><span class="cn">${'①②③④⑤'[k - 1]}</span> 선지</div>`).join('') + '</div>';
const DB = { hws: [{ teacher: '이현지', code: '일반 과제', data: { count: 2, items: {} } }], posts: [], saved: null, qa: [], patches: [], deletes: [], calls: [] };

function fake(rt, u, method, body) {
  if (u.includes('teacher-gate.js') || u.includes('activity.js') || u.includes('me-back.js')) return rt.fulfill({ body: '', contentType: 'text/javascript' });
  if (u.includes('teacher-name.js')) return rt.fulfill({ body: 'window.shuegukTeacherName=()=>Promise.resolve("이현지");', contentType: 'text/javascript' });
  if (u.includes('/auth/v1/token')) return rt.fulfill({ json: { access_token: 'T', expires_in: 3600 } });
  if (u.includes('fonts.g')) return rt.fulfill({ body: '' });
  if (u.includes('script.google.com') && u.includes('alimConfig')) return rt.fulfill({ json: { result: 'success', ready: true, templates: { hwork_reply: { ready: true }, hwork_todo: { ready: true } } } });
  if (u.includes('script.google.com')) { const b = JSON.parse(body || '{}'); DB.posts.push(b); if (b.action === 'editReqAdd' && DB.reqFail > 0) { DB.reqFail--; return rt.fulfill({ status: 200, contentType: 'text/html', body: '<html>Sorry, unable to open the file</html>' }); } if (b.action === 'alimSend') return rt.fulfill({ json: { result: 'success', sent: [{ ok: true }] } }); return rt.fulfill({ json: { ok: true, result: 'success', msg: '저장되었습니다' } }); }
  const rest = u.split('/rest/v1')[1] || '';
  if (rest.startsWith('/gbank_items')) {
    const m = rest.match(/id=eq\.(\d+)/), mi = rest.match(/id=in\.\(([\d,]+)\)/);
    if (mi) return rt.fulfill({ json: ITEMS.filter(x => mi[1].split(',').includes(String(x.id))) });
    return rt.fulfill({ json: m ? ITEMS.filter(x => x.id == m[1]) : (rest.includes('offset=0') ? ITEMS : []) });
  }
  if (rest.startsWith('/gbank_passages') && rest.includes('pid=in.')) return rt.fulfill({ json: PAS });
  if (rest.startsWith('/gbank_passages')) { const m = rest.match(/pid=eq\.([^&]+)/); return rt.fulfill({ json: m ? PAS.filter(p => p.pid === decodeURIComponent(m[1])) : (rest.includes('offset=0') ? PAS : []) }); }
  if (rest.startsWith('/hwork_homeworks')) {
    if (method === 'POST') { DB.saved = JSON.parse(body)[0]; return rt.fulfill({ status: 201, body: '' }); }
    if (method === 'PATCH') { DB.hwPatch = (DB.hwPatch || []).concat([JSON.parse(body)]); return rt.fulfill({ status: 204, body: '' }); }
    if (globalThis.MARK_MODE && rest.includes('teacher=eq')) return rt.fulfill({ json: [{ id: 7, data: { teacher: '이현지', code: DB.sub.code, count: 2, items: { '1': { ans: '1) 가', type: 'essay', photo: true, mark: 'count', of: 16 }, '2': { ans: '예시', type: 'essay', photo: true, mark: 'abcf' } } } }] });
    if (rest.includes('select=id,data')) return rt.fulfill({ json: [{ id: 7, data: { teacher: '이현지', code: DB.sub ? DB.sub.code : '', count: 3, items: { '1': { ans: '2', type: 'choice5' }, '2': { ans: '3', type: 'choice5' }, '3': { ans: '4', type: 'choice5' } }, bank: { '1': 101, '2': 102, '3': 103 } } }] });
    if (rest.includes('select=code,bank:data-%3Ebank') || rest.includes('select=code,bank:data->bank')) { DB.prevQ = rest; return rt.fulfill({ json: [{ code: '[모의고사 문법] 음운 1회', bank: { '1': 101, '2': 102, '3': 103 } }, { code: '다른 과제', bank: { '5': 102 } }] }); }   // 지난 답장 — bank 칸만 받는다 (2026-12-19)
    if (rest.includes('teacher=eq') && RS_MODE) return rt.fulfill({ json: [{ data: { count: 3 } }] });
    if (rest.includes('teacher=eq')) return rt.fulfill({ json: [{ data: { bank: { '1': 101, '2': 102, '3': 103 } } }] });
    return rt.fulfill({ json: rest.includes('offset=0') ? DB.hws : [] });
  }
  if (rest.startsWith('/hwork_src_items') && method === 'PATCH') { DB.srcPatch = (DB.srcPatch || []).concat([{ rest, b: JSON.parse(body) }]); return rt.fulfill({ json: [{ no: '2' }] }); }
  if (rest.startsWith('/hwork_src_items')) { DB.calls.push({ fn: 'src', rest }); return rt.fulfill({ json: [{ no: '2', html: RQ(2), pid: 'wb-P1', type: '5지', ans: '③', essay: '', src: '건대부고3 24 1 중간', err: false, book: '문장 1권(기본·실력)', expl: '교사 해설 글', wrong: '① 첫 오답 ② 둘째 오답' }] }); }
  if (rest.startsWith('/hwork_src_passages')) return rt.fulfill({ json: [{ pid: 'wb-P1', html: '<div class="psg">교재 지문 글 나랏 말ᄊᆞ미</div>' }] });
  if (rest.startsWith('/assignments')) return rt.fulfill({ json: rest.includes('offset=0') ? [{ seq: 1, date: '2026-11-20', item: '이현지 / [모의고사 문법] 음운 1회', type: '전체', target: '', due: '' }] : [] });
  if (rest.startsWith('/students')) return rt.fulfill({ json: rest.includes('offset=0') ? [{ code: 'tok-kim', name: '김철수', school: '화정고', grade: '고1', enrolled: '재원', phone_student: '010-1234-5678' }, { school: '화정고', enrolled: '재원' }, { school: '능곡고', enrolled: '재원' }, { school: '옛학교', enrolled: '퇴원' }] : [] });
  if (rest.startsWith('/hwork_submissions') && method === 'GET' && rest.includes('teacher=eq')) return rt.fulfill({ json: DB.sub ? [DB.sub] : [] });
  if (rest.startsWith('/hwork_submissions') && method === 'DELETE') { DB.subDel = (DB.subDel || []).concat([rest]); return rt.fulfill({ json: [DB.sub] }); }
  if (rest.startsWith('/hwork_submissions') && method === 'PATCH') { const b = JSON.parse(body); DB.subPatch = (DB.subPatch || []).concat([b]); Object.assign(DB.sub, b); return rt.fulfill({ status: 204, body: '' }); }
  if (rest.startsWith('/hwork_submissions?select=id,checked,check_done&id=in.(')) { const ids = rest.match(/id=in\.\(([^)]*)\)/)[1].split(','); const o = {}; DB.qa.forEach(m => { if (m.s && ids.includes(String(m.sub_id))) o[m.sub_id] = { id: m.sub_id, checked: m.s.checked || null, check_done: m.s.check_done || null }; }); return rt.fulfill({ json: Object.values(o) }); }   // 질문 목록 checked 따로(2026-12-17)
  if (rest.startsWith('/hwork_submissions') && /id=in\.\(/.test(rest)) { const ids = (rest.match(/id=in\.\(([^)]*)\)/) || [])[1].split(','); return rt.fulfill({ json: DB.sub && ids.includes(String(DB.sub.id)) ? [DB.sub] : [] }); }
  if (rest.startsWith('/hwork_submissions')) { const m = rest.match(/id=eq\.(\d+)/); return rt.fulfill({ json: m && DB.sub && DB.sub.id == m[1] ? [DB.sub] : [] }); }
  if (rest.startsWith('/hwork_retests')) return rt.fulfill({ json: [] });
  if (rest.startsWith('/hwork_reply_files') && method === 'GET') return rt.fulfill({ json: [] });
  if (rest.startsWith('/hwork_reply_files')) { DB.files = (DB.files || []).concat(JSON.parse(body)); return rt.fulfill({ status: 201, body: '' }); }
  if (rest.startsWith('/hwork_answer_photos') && globalThis.MARK_MODE) return rt.fulfill({ json: rest.includes('select=data') ? [] : [{ id: 9, sub_id: 88, q: '2', w: 10, h: 10, created_at: '2026-12-09T06:00:00Z' }] });
  if (rest.startsWith('/hwork_qa_drafts')) {   // 클로슈 답장 초안(리포트 092)
    if (method === 'PATCH') { DB.draftPatch = (DB.draftPatch || []).concat([{ rest, b: JSON.parse(body) }]); return rt.fulfill({ status: 204, body: '' }); }
    if (method === 'POST') { DB.draftPost = (DB.draftPost || []).concat([{ rest, b: JSON.parse(body) }]); return rt.fulfill({ status: 201, body: '' }); }
    if (rest.includes('note=eq.')) return rt.fulfill({ json: (DB.draftPost || []).flatMap(x => x.b) });
    if (rest.includes('used_at=not.is.null')) return rt.fulfill({ json: (DB.drafts || []).filter(d => d.used_at) });   // 보낸 초안(2026-12-21)
    const m = rest.match(/sub_id=eq\.(\d+)/); const L = (DB.drafts || []).filter(d => !d.used_at && !d.dismissed_at);
    return rt.fulfill({ json: m ? L.filter(d => d.sub_id == m[1]) : L });
  }
  if (rest.startsWith('/hwork_qa')) {
    if (method === 'GET' && rest.startsWith('/hwork_qa?select=id,body&id=in.(')) { const ids = rest.match(/id=in\.\(([^)]*)\)/)[1].split(','); return rt.fulfill({ json: DB.qa.filter(x => ids.includes(String(x.id))).map(x => ({ id: x.id, body: x.body })) }); }   // 질문 목록 글 따로(2026-12-17)
    if (method === 'GET') { const m = rest.match(/sub_id=eq\.(\d+)/); return rt.fulfill({ json: m ? DB.qa.filter(x => x.sub_id == m[1]) : DB.qa.slice().sort((a, b) => b.id - a.id) }); }
    if (method === 'POST') { const r = JSON.parse(body); const row = Object.assign({ id: 900 + DB.qa.length, at: new Date().toISOString(), read_at: null, mine: '', s: (DB.qa[0]||{}).s }, r); DB.qa.push(row); DB.calls.push({ fn: 'qa-post', r }); return rt.fulfill({ status: 201, json: [row] }); }
    if (method === 'PATCH') { DB.patches.push(rest); return rt.fulfill({ status: 204, body: '' }); }
    if (method === 'DELETE') { DB.deletes.push(rest); return rt.fulfill({ status: 204, body: '' }); }
  }
  // 학생 함수
  const fn = (u.match(/\/rpc\/([a-z_]+)/) || [])[1];
  if (fn) { const p = (JSON.parse(body || '{}').p) || {}; DB.calls.push({ fn, p }); return rt.fulfill({ json: rpc(fn, p) }); }
  return rt.fulfill({ status: 404, body: '' });
}

const BANK = { '1': 101, '2': 102, '3': 103 };
const KEY = { '1': 2, '2': 4, '3': 1 };
const S = { id: 55, key: 'ffffffffffffffffffffffffffffffff', review: {}, msgs: [] };
function rpc(fn, p) {
  if (fn === 'hwork_list') return { ok: true, list: [{ teacher: '이현지', code: '[모의고사 문법] 음운 1회', due: '', closed: false }] };
  if (fn === 'hwork_meta') return { ok: true, meta: { teacher: '이현지', code: '[모의고사 문법] 음운 1회', count: 3, schools: ['화정고'], items: { '1': { type: 'choice5' }, '2': { type: 'choice5' }, '3': { type: 'choice5' } }, due: '', closed: false, bank: true } };
  if (fn === 'hwork_qs' && RS_MODE) return { ok: true, style: 'real', items: { '1': { html: RQ(1), pid: 'wb-P1', src: 'A고' }, '2': { html: RQ(2), pid: 'wb-P1', src: 'B고' }, '3': { html: RQ(3).replace('<div class="qb">', '<div class="qb"><div class="errq">※ 오류 문항입니다. 풀지 말고 넘어가세요.</div>'), pid: '', src: 'C고' } }, passages: { 'wb-P1': '<div class="psg">교재 지문 글 나랏 말ᄊᆞ미</div>' } };
  if (fn === 'hwork_qs') { const it = {}, ps = {}; for (const k in BANK) { const g = ITEMS.find(x => x.id === BANK[k]); it[k] = { html: g.html, pid: g.pid, src: g.src }; if (g.pid) ps[g.pid] = PAS.find(x => x.pid === g.pid).html; } return { ok: true, items: it, passages: ps }; }
  if (fn === 'hwork_submit') {
    const d = {}; let got = 0; for (const q in KEY) { const okv = String(p.answers[q]) === String(KEY[q]); if (okv) got++; d[q] = { type: 'choice5', mine: String(p.answers[q] || ''), ok: okv }; if (okv) d[q].ans = String(KEY[q]); }
    S.detail = d; S.teacher = p.teacher; S.code = p.code; S.name = p.name;
    return { ok: true, id: S.id, key: S.key, result: { got, total: 3, count: 3, detail: d }, student: { teacher: p.teacher, code: p.code, school: p.school, grade: p.grade, name: p.name } };
  }
  if (fn === 'hwork_qa_mine') return p.key === 'tok-kim' ? { ok: true, list: [{ id: S.id, key: S.key, teacher: '이현지', code: S.code, ts: '2026-11-17 15:00', unread: 1, msgs: 2, done: false }] } : { ok: false, error: 'no_student' };
  if (p.id !== S.id || p.key !== S.key) return { ok: false, error: '제출 기록을 찾을 수 없습니다.' };
  const msgs = () => S.msgs.map(m => Object.assign({}, m));
  if (fn === 'hwork_qa_list') { const r = msgs(); S.msgs.forEach(m => { if (m.who === '선생님') m.read = true; }); return { ok: true, msgs: r }; }
  if (fn === 'hwork_qa_post') { if (!p.text) return { ok: false, error: '질문을 적어 주세요.' }; S.msgs.push({ id: S.msgs.length + 1, q: p.q, who: '학생', name: S.name, body: p.text, mine: (S.detail[p.q]||{}).mine||'', at: '2026-11-17 15:10', read: false }); return { ok: true, msgs: msgs() }; }
  if (fn === 'hwork_flag') { (S.review[p.q] = S.review[p.q] || { tries: [] })[p.kind] = { at: '15:10', text: p.text }; return { ok: true, q: p.q, kind: p.kind, at: '15:10' }; }
  if (fn === 'hwork_expl' && RS_MODE) { if (!S.detail[p.q].ok && !(S.review[p.q] || {}).cleared_at) return { ok: false, reason: 'locked', error: '잠김' }; return Object.assign({ ok: true, q: p.q, kind: 'src', type: '5지', ans_text: '②', essay: '', err: false }, globalThis.SRC_EXPL ? { expl: '교재 해설 문장', wrong: '① 오답 하나 ③ 오답 둘' } : {}); }
  if (fn === 'hwork_expl') { if (!S.detail[p.q].ok && !(S.review[p.q] || {}).cleared_at) return { ok: false, reason: 'locked', error: '잠김' }; const g = ITEMS.find(x => x.id === BANK[p.q]); return { ok: true, ans: g.ans, good: g.good, bad: g.bad }; }
  if (fn === 'hwork_qa_clear') { if (!S.msgs.some(m => m.q === p.q && m.who === '선생님')) return { ok: false, error: '선생님 답장이 온 뒤에 누를 수 있어요.' };
    const r = S.review[p.q] = Object.assign({ tries: [] }, S.review[p.q] || {}, { understood_at: '2026-11-17 16:05' }); let cl = false;
    if (S.detail[p.q].ok === false && !r.cleared_at) { r.cleared_at = '2026-11-17 16:05'; r.via = 'qa'; cl = true; }
    return { ok: true, q: p.q, cleared: cl, at: '2026-11-17 16:05', review: r, ans: r.cleared_at ? String(KEY[p.q]) : null, done: false }; }
  if (fn === 'hwork_check_seen') { S.seen = '2026-11-17 21:10'; return { ok: true, at: S.seen }; }
  if (fn === 'hwork_retry_state') return { ok: true, stage: 'fix', teacher: S.teacher, code: S.code, name: S.name, got: 1, total: 3, detail: S.detail, review: S.review, answers: {},
    checked: S.checked || {}, check_done: S.done || null, check_seen_at: S.seen || null };
  return { ok: false };
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await ctx.route('**/*', rt => { const r = rt.request(), u = r.url(); if (u.startsWith(U)) return rt.continue(); return fake(rt, u, r.method(), r.postData()); });
  ctx.on('page', pg => pg.on('dialog', d => d.accept()));
  // 처음 열면 주간지 과제만(이전 과제 숨김, 2026-12-16) — 아래 검사들은 이전 과제를 쓰므로 '전체'로 둔다
  await ctx.addInitScript(() => { try { localStorage.setItem('hw_wl_set', ''); localStorage.setItem('hw_t_set', ''); } catch (e) {} });
  // ── 1. 출제·인쇄 — 슈핏 문법으로 옮김(허브 tools/shufit-e2e.js) ──

  // ── 2. 학생 문제 화면 · 질문 ──
  const sctx = await b.newContext({ viewport: { width: 400, height: 860 } });
  await sctx.route('**/*', rt => { const r = rt.request(), u = r.url(); if (u.startsWith(U)) return rt.continue(); return fake(rt, u, r.method(), r.postData()); });
  const s = await sctx.newPage(); s.on('dialog', d => d.accept());
  const serr = []; s.on('pageerror', e => serr.push(e.message));
  await s.goto(U + 'hwork.html?c=' + encodeURIComponent('[모의고사 문법] 음운 1회') + '&t=' + encodeURIComponent('이현지') + '&nm=' + encodeURIComponent('김철수') + '&sc=' + encodeURIComponent('화정고') + '&gr=' + encodeURIComponent('고1'));
  await s.waitForSelector('#dndBox'); await s.click('.dnd-go');
  // 빠른 제출이 기본 — 문제·지문은 숨고 답 칸만 (2026-11-21)
  ok(await s.locator('#qmode button.on').getAttribute('data-qm') === 'fast', '처음엔 빠른 제출');
  ok(await s.locator('#q1 .gq .stem').isHidden() && await s.locator('#qwrap .gqp').isHidden() && await s.locator('#q1 .choices').isVisible(), '빠른 제출 — 문제·지문 숨김, 답 칸은 보임');
  ok(!(await s.locator('#q1').getAttribute('class')).includes('bank'), '빠른 제출 — 카드는 답안표 모양');
  await s.click('#q1 .choices button:nth-child(4)');
  await s.click('#qmode [data-qm="paper"]');
  ok(await s.locator('#q1 .choices button:nth-child(4)').evaluate(e => e.classList.contains('sel')), '문제지 입력으로 바꿔도 고른 답 그대로');
  await s.click('#q1 .choices button:nth-child(4)');
  ok(await s.evaluate(() => localStorage.getItem('hw_qmode')) === 'paper', '고른 방식을 이 기기에 기억');
  ok(await s.locator('#qwrap .gqp').count() === 1, '지문 한 번');
  ok((await s.locator('#qwrap .gqp .prng').textContent()) === '[1~2]', '지문 범위 [1~2]');
  ok(await s.locator('#q1 .gq .stem').isVisible(), '문항 1 문제 글이 보임');
  ok(await s.locator('#q1.bank .qtype').isHidden(), '은행 과제는 종류 글 숨김');
  ok(await s.locator('#q1 .gq .cn.ok').count() === 0, '학생 화면에 정답 표시 없음');
  await s.click('#q1 .choices button:nth-child(2)'); await s.click('#q2 .choices button:nth-child(1)'); await s.click('#q3 .choices button:nth-child(3)');
  await s.click('#submit'); await s.waitForSelector('#rvq1');
  ok(await s.locator('#report .rvbar [data-rv-bar]').count() === 3, '결과 — 번호 막대 3칸');
  ok(await s.locator('#rvq2 .qbox').count() === 1, '틀린 문항 카드 열림 · 문제 보기');
  ok((await s.locator('#rvq2 .hid').textContent()).includes('클리어'), '틀린 문항 정답은 클리어하면 보임');
  if (SHOT) await s.screenshot({ path: path.join(SHOT, 'bank-student-report.png'), fullPage: true });
  await s.click('#qaGo2'); ok(!DB.calls.some(c => c.fn === 'hwork_qa_post'), '빈 질문은 안 보냄');
  await s.fill('#qaIn2', 'ㄴ이 왜 틀렸는지 모르겠어요'); await s.click('#qaGo2');
  await s.waitForSelector('#rvq2 .rvthr .msg.st');
  const post2 = DB.calls.find(c => c.fn === 'hwork_qa_post');
  ok(post2 && post2.p.q === '2' && post2.p.text.includes('ㄴ이'), '카드 안에서 질문 보냄 — 문항 번호');
  ok(DB.calls.some(c => c.fn === 'hwork_flag' && c.p.kind === 'help' && c.p.q === '2'), '오답하기 선생님께 넘김(help)도 함께');
  ok((await s.locator('#rvq2 .rvthr .msg.st').textContent()).includes('그때 답 1'), '말풍선에 그때 답');
  // 선생님 답장 → 주소로 다시 열면 그 문항 카드가 열려 있음
  S.msgs.push({ id: 9, q: '2', who: '선생님', name: '이현지', body: '보기의 ㄴ을 다시 읽어 보세요', at: '2026-11-17 16:00', read: false });
  await s.goto(U + 'hwork.html?sid=55&k=tok-kim&q=2');
  await s.waitForSelector('#rvq2 .rvthr .msg.tc');
  ok((await s.locator('#rvq2 .msg.tc').textContent()).includes('ㄴ을 다시'), '주소 sid·k(접근코드)로 열면 그 문항 대화가 바로 — 선생님 답장');
  // 답장을 받은 뒤 — 이해했어요 · 클리어 / 다시 질문하기 (2026-11-17 원장님)
  ok((await s.textContent('#rvq2 .ack2')).includes('이해했어요 · 클리어') && await s.locator('#qaIn2').count() === 0, '답장 뒤 — 질문 칸 대신 [이해했어요 · 클리어][다시 질문하기]');
  await s.click('#rvq2 .ack2 .no'); await s.waitForSelector('#qaIn2');
  ok((await s.textContent('#rvq2 .cmp .lab')).includes('다시 질문하기'), '[다시 질문하기] → 질문 칸');
  await s.reload(); await s.waitForSelector('#qaOk2');
  await s.click('#qaOk2'); await s.waitForSelector('#rvq2 .und');
  ok(DB.calls.some(c => c.fn === 'hwork_qa_clear' && c.p.q === '2' && c.p.key === S.key), '클리어 — 제출 열쇠로 hwork_qa_clear');
  ok((await s.textContent('#rvq2 .qh2')).includes('클리어 · 답장 보고 이해') && (await s.textContent('#rvq2 .qh2')).includes('정답 4'), '클리어 표시 · 정답이 열림');
  ok(await s.locator('#rvq2 .reask').count() === 1 && await s.locator('#rvq2 .ack2').count() === 0, '이해한 뒤 — [아직 궁금한 게 있어요 · 다시 질문하기]만');
  if (SHOT) await s.locator('#rvq2').screenshot({ path: path.join(SHOT, 'qa-clear.png') });
  if (!(await s.locator('#rvq1 .cmp').count())) await s.click('#rvq1 [data-rv-tog]');
  ok(await s.locator('#rvq1 #ex1 button').count() === 1, '맞힌 문항은 해설 보기 버튼');
  await s.click('#ex1 button'); await s.waitForSelector('#ex1 .expl');
  ok((await s.locator('#ex1 .expl').textContent()).includes('정답 ②') && (await s.locator('#ex1 .expl').textContent()).includes('해설 일'), '해설 보임');
  ok(!s.url().includes(S.key), '주소에 제출 열쇠 없음');
  ok(!serr.length, '학생 화면 오류 없음 ' + serr.join(' | '));

  // ── 3. 선생님 채점 결과 화면(같은 화면 · 문항 카드 안 답장) ──
  const sub = { id: 55, teacher: '이현지', code: '[모의고사 문법] 음운 1회', name: '김철수', school: '화정고', grade: '고1', ts: '2026-11-17 15:00', got: 1, total: 3,
    detail: { '1': { type: 'choice5', mine: '2', ok: true }, '2': { type: 'choice5', mine: '1', ok: false }, '3': { type: 'choice5', mine: '3', ok: false } },
    review: { '2': { tries: [{ wrong: '1', why_wrong: '느낌으로', pick: '3', why_right: '비교', ok: false }], help: { at: '15:10' } },
      '3': { tries: [{ wrong: '3', why_wrong: '헷갈림', pick: '1', why_right: '지문', ok: true }], cleared_at: '2026-11-17 15:20' } } };
  sub.checked = {}; sub.check_done = null; sub.check_seen_at = null;
  DB.sub = sub;
  DB.qa = [{ id: 1, sub_id: 55, q: '2', who: '학생', name: '김철수', body: 'ㄴ이 왜 틀렸는지 모르겠어요', mine: '3', at: '2026-11-17T06:10:00Z', read_at: null, s: sub }];
  DB.qa.push({ id: 3, sub_id: 55, q: '1', who: '학생', name: '김철수', body: '맞혔는데 ㄴ의 성분이 궁금해요', mine: '2', at: '2026-11-17T06:00:00Z', read_at: null, s: sub });
  DB.qa.push({ id: 50, sub_id: 70, q: '5', who: '선생님', name: '남주혜', body: '지난 설명 — 보기의 ㄴ은 반모음입니다', mine: '', at: '2026-11-10T06:10:00Z', read_at: null,
    files: [{ name: '풀이.png', size: 10, mime: 'image/png', path: 'r/70/abc.png' }], s: { code: '다른 과제', name: '박영희' } });
  DB.qa.push({ id: 51, sub_id: 71, q: '1', who: '선생님', name: '남주혜', body: '다른 문항 설명', mine: '', at: '2026-11-10T06:10:00Z', read_at: null, s: { code: '다른 과제', name: '박영희' } });
  const t = await ctx.newPage(); const terr = []; t.on('pageerror', e => terr.push(e.message));
  await t.goto(U + 'hwork_result.html?sid=55&q=2'); await t.waitForSelector('#rvq2 .rvthr');
  const cs = await t.evaluate(() => { const e = document.querySelector('#rvq2 .cn.ok'); const st = getComputedStyle(e); const r = e.getBoundingClientRect(); return { txt: e.textContent, bg: st.backgroundColor, col: st.color, w: Math.round(r.width), h: Math.round(r.height), after: getComputedStyle(e, '::after').content, before: getComputedStyle(e, '::before').content }; });
  ok(cs.txt === '4' && cs.bg === 'rgb(95, 148, 136)' && cs.col === 'rgb(255, 255, 255)' && cs.w === cs.h && cs.after === 'none' && cs.before === 'none', '정답 번호 — 원 글자를 숫자로 바꿔 그 칸을 동그라미로 칠함(덧칠 없음) ' + JSON.stringify(cs));
  ok((await t.textContent('#rvq2 .prev summary')).includes('같은 문제에 남긴 답장 1개'), '같은 문항 id(다른 과제 5번)의 지난 답장 1개 — 다른 문항 답장은 빠짐');
  await t.click('#rvq2 .prev summary'); await t.click('[data-pv="2|0"]');
  ok((await t.inputValue('textarea[data-rin="2"]')).includes('지난 설명'), '불러오기 → 답장 칸에 글');
  ok((await t.textContent('[data-reuse="2"]')).includes('풀이.png'), '지난 첨부도 다시 보낼 목록에');
  ok((await t.locator('#rvq2 .gq .stem').textContent()) === '지문 세트 둘째 문항', '결과 화면 — 문제');
  ok((await t.locator('#rvq2 details.expl summary').textContent()) === '해설 보기' && (await t.locator('#rvq2 details.expl').textContent()).length > 6, '문항 은행 과제 — 선생님 화면 해설 보기(gbank good·bad)');
  ok(await t.locator('[data-rv-bar="1"] .qd.w').count() === 1 && await t.locator('[data-rv-bar="3"] .qd').count() === 0, '맞힌 문항(1번)에 걸린 질문 — 번호 막대에 빨간 점');
  ok((await t.textContent('.rv2 .lg')).includes('답장 필요한 질문 1번·2번'), '범례에 답장 필요한 질문 번호');
  ok((await t.locator('#rvq1 .pill.wt').textContent()) === '답장 필요' && await t.locator('#rvq1 .rvthr, #rvq1 textarea').count() > 0, '1번 카드 — 답장 필요 알약 · 처음부터 열림');
  ok(await t.locator('#rvq2 .cn.ok').count() === 1, '선생님 화면 — 정답 동그라미');
  ok((await t.getAttribute('#backList', 'href')).endsWith('hwork_teacher.html?t=' + encodeURIComponent('이현지')), '돌아가기 = 로그인 이름이 골라진 제출 목록');
  ok((await t.locator('#rvq2').textContent()).includes('느낌으로'), '오답하기 기록(이유) 보임');
  // 과제 댓글 (2026-12-16) — 채점 결과 아래 칸, q '0' 으로 선생님 글
  ok(await t.locator('#rvq0 textarea[data-rin="0"]').count() === 1 && (await t.textContent('#rvq0 h2')) === '과제 댓글', '선생님 화면 — 과제 댓글 칸');
  await t.fill('textarea[data-rin="0"]', '오답하기가 남았어요. 이번 주 안에 마쳐 볼까요?'); await t.click('[data-send="0"]');
  await t.waitForFunction(() => document.querySelector('#rvq0 .rvthr'));
  const cmtP = DB.calls.filter(c => c.fn === 'qa-post').pop();
  ok(cmtP && cmtP.r.q === '0' && cmtP.r.who === '선생님' && cmtP.r.body.includes('이번 주') && (await t.textContent('#rvq0 .rvthr')).includes('이번 주'), '과제 댓글 — q 0 선생님 글로 저장·보임');
  await t.waitForTimeout(300);
  ok(DB.patches.some(x => x.includes('id=in.(1)')), '열면 학생 글 읽음 처리');
  await t.fill('textarea[data-rin="2"]', '보기 ㄴ의 둘째 문장을 다시 보세요'); await t.click('[data-send="2"]');
  await t.waitForFunction(() => document.getElementById('toast').textContent.includes('답장을 보냈어요'));
  ok((DB.files || []).some(f => f.path === 'r/70/abc.png' && f.sub_id === 55 && f.q === '2'), '지난 첨부를 같은 파일로 다시 이음(올리지 않음) ');
  const r = DB.calls.find(c => c.fn === 'qa-post' && c.r.q === '2');
  ok(r && r.r.who === '선생님' && r.r.name === '이현지' && r.r.sub_id === 55 && r.r.q === '2', '답장 POST — 선생님·이름·제출·문항');
  await t.waitForSelector('#rvq2 .msg.tc');
  // 답장 수정·지우기 (2026-11-20)
  ok(await t.locator('#rvq2 .msg.tc [data-edit]').count() >= 1 && await t.locator('#rvq2 .msg.st [data-edit]').count() === 0, '선생님 답장에만 [수정][지우기]');
  const eid = await t.getAttribute('#rvq2 .msg.tc [data-edit] >> nth=-1', 'data-edit');
  await t.click('[data-edit="' + eid + '"]'); await t.waitForSelector('textarea[data-edt="' + eid + '"]');
  ok((await t.inputValue('textarea[data-edt="' + eid + '"]')).includes('둘째 문장'), '[수정] → 지금 글이 든 고치기 칸');
  await t.fill('textarea[data-edt="' + eid + '"]', '고친 답장입니다'); await t.click('[data-edsave="' + eid + '"]');
  await t.waitForFunction(() => document.getElementById('toast').textContent.includes('답장을 고쳤어요'));
  const ep = DB.patches.find(x => x.includes('id=eq.' + eid));
  ok(!!ep, '수정 PATCH — 그 답장 id');
  const before = DB.deletes.length;
  await t.click('[data-qdel="' + eid + '"]');
  await t.waitForFunction(() => document.getElementById('toast').textContent.includes('답장을 지웠어요'));
  ok(DB.deletes.length === before + 1 && DB.deletes[before].includes('id=eq.' + eid), '지우기 — 확인 뒤 DELETE');
  // 답장 필요한 질문만 보기 — 다 답해야 답장 알림톡이 열린다
  ok(await t.locator('#alimBtn[disabled]').count() === 1 && (await t.textContent('.chc')).includes('답장 필요한 질문 1개에 답장하거나'), '1번 질문이 남아 있으면 답장 알림톡 잠김');
  ok((await t.textContent('[data-rv-flt="답장 필요"]')).includes('1'), '거르기 [답장 필요 1]');
  await t.click('#waitBtn');
  ok(await t.locator('.rv2 .qs > [id^="rvq"]').count() === 1 && await t.locator('#rvq1 textarea[data-rin="1"]').count() === 1, '[답장 필요한 질문만 보기] → 1번 카드만 · 열려 있음');
  await t.click('#rvq1 .qchk button'); await t.waitForSelector('#rvq1 .qchk .on, .rv2 .empty');   // 답장 없이 [잘 고쳤습니다]만 눌러도 처리 (2026-11-19)
  DB.subPatch = [];
  await t.waitForSelector('.rv2 .empty');
  ok((await t.textContent('.rv2 .empty')).includes('모두 처리했습니다') && await t.locator('#waitBtn').count() === 0, '[잘 고쳤습니다]만 눌러도 처리 — 빈 안내 · 보기 버튼 사라짐');
  await t.click('[data-rv-flt="전체"]'); await t.click('[data-rv-tog="2"]').catch(() => {}); if (!(await t.locator('textarea[data-rin="2"]').count())) await t.click('[data-rv-tog="2"]');
  // 답장 알림톡 — 과제마다 한 번
  await t.waitForSelector('#alimBtn:not([disabled])');
  await t.click('#alimBtn'); await t.waitForFunction(() => document.getElementById('toast').textContent.includes('알림톡을 보냈어요'));
  const al = DB.posts.find(x => x.action === 'alimSend' && x.kind === 'hwork_reply');
  ok(al && al.items[0].to === '01012345678' && al.items[0].who === '학생' && /^H:55\|\d+$/.test(al.items[0].date) && al.items[0].vars.과제 === '음운 1회' && al.items[0].vars.접근코드 === 'tok-kim' && al.items[0].vars.학생명 === '김철수', '답장 알림톡 — 학생 번호·과제·접근코드·중복 키 H:제출|마지막 답장 ' + JSON.stringify(al && al.items[0]));
  // 클리어한 문항 모두 잘 고쳤습니다
  ok((await t.textContent('.chc .soft')).includes('클리어한 3번 모두 잘 고쳤습니다'), '[클리어한 n번 모두 잘 고쳤습니다] 버튼');
  await t.click('.chc .soft'); await t.waitForFunction(() => !document.querySelector('.chc .soft'));
  ok(DB.subPatch && DB.subPatch[0].checked['3'] && !DB.subPatch[0].checked['2'], '한꺼번에 — 클리어한 3번만 확인');
  DB.subPatch = [];
  // 선생님 확인 · 과제 검사 완료 (리포트 074)
  ok(await t.evaluate(() => getComputedStyle(document.querySelector('textarea[data-rin="2"]')).minHeight) === '150px' && (await t.getAttribute('textarea[data-rin="2"]', 'maxlength')) === '5000', '답장 칸 — 높이 150px · 5000자');
  await t.click('#rvq2 .qchk button'); await t.waitForSelector('#rvq2 .qchk .on');
  ok(DB.subPatch && DB.subPatch[0].checked['2'] && DB.subPatch[0].checked['2'].by === '이현지', '문항 [확인했어요] — checked[2] 이현지');
  // 과제 미완료 알림톡 — 오답하기 안 한 문항이 있을 때
  ok(await t.locator('#todoBtn').count() === 0, '남은 오답하기가 없으면(클리어·도움 요청) 미완료 알림톡 버튼 없음');
  ok((await t.textContent('#rvq2 .qh2')).includes('♥ 이현지 확인'), '선생님 카드 머리에 ♥ 확인한 선생님 이름 (2026-12-17)');
  await t.fill('#chkNote', '오답 이유를 잘 적었어요'); await t.click('.chc button'); await t.waitForSelector('.chc .done');
  const last = DB.subPatch[DB.subPatch.length - 1];
  ok(last.check_done && last.check_done.note === '오답 이유를 잘 적었어요' && last.check_done.by === '이현지' && Object.keys(last.checked).length === 3, '과제 검사 완료 — 한마디·모든 문항 확인');
  if (SHOT) await t.screenshot({ path: path.join(SHOT, 'bank-teacher-result.png'), fullPage: true });
  ok(!terr.length, '선생님 결과 화면 오류 없음 ' + terr.join(' | '));
  // 휴대폰(390px) — 선생님 결과 화면
  const tm = await ctx.newPage(); await tm.setViewportSize({ width: 390, height: 844 });
  await tm.goto(U + 'hwork_result.html?sid=55&q=2'); await tm.waitForSelector('#rvq2 .rvthr');
  ok(await tm.evaluate(() => document.documentElement.scrollWidth <= 391), '휴대폰 — 가로로 밀리지 않음 (' + await tm.evaluate(() => document.documentElement.scrollWidth) + ')');
  if (SHOT) { await tm.screenshot({ path: path.join(SHOT, 'teacher-mobile-top.png') }); await tm.screenshot({ path: path.join(SHOT, 'teacher-mobile-full.png'), fullPage: true }); }
  await tm.close();
  // 미완료 알림톡 — 3번을 오답하기 전으로 되돌린 제출
  delete DB.sub.review['3']; DB.sub.review_at = null;
  const tt = await ctx.newPage(); await tt.goto(U + 'hwork_result.html?sid=55'); await tt.waitForSelector('#todoBtn:not([disabled])');
  ok((await tt.textContent('.chc')).includes('아직 오답하기 안 한 문항 3번'), '미완료 알림톡 — 남은 문항 안내');
  await tt.click('#todoBtn'); await tt.waitForFunction(() => document.getElementById('toast').textContent.includes('알림톡을 보냈어요'));
  const td = DB.posts.find(x => x.action === 'alimSend' && x.kind === 'hwork_todo');
  ok(td && /^T:55\|\d{4}-\d{2}-\d{2}$/.test(td.items[0].date) && td.items[0].to === '01012345678', '미완료 알림톡 — 하루 한 번 키 T:제출|날짜');
  // 다시 입력하기 요청 (2026-12-06) — 학생이 남긴 요청이 과제 검사 상자 맨 위에, [요청대로 제출 초기화]
  DB.qa.push({ id: 880, sub_id: 55, q: '1', who: '학생', name: DB.sub.name, body: '[다시 입력하기 요청] 한 칸씩 밀려 적었어요', mine: '', at: '2026-11-28 10:00', read_at: null, s: DB.qa[0].s });
  await tt.reload(); await tt.waitForSelector('#resetBtn');
  ok((await tt.textContent('.chc .redo')).includes('다시 입력하기를 요청했습니다') && (await tt.textContent('.chc .redo')).includes('한 칸씩 밀려'), '다시 입력 요청 — 과제 검사 상자에 요청·이유');
  ok(await tt.locator('.chc button.redo').count() === 1, '다시 입력 요청 — [요청대로 제출 초기화]');
  // 제출 초기화 — 확인 창 뒤 그 제출만 DELETE, 목록으로 돌아감 (2026-11-28)
  ok((await tt.textContent('#resetBtn')) === '제출 초기화', '제출 초기화 버튼');
  const dlg = []; tt.on('dialog', d => dlg.push(d.message()));
  const del0 = DB.deletes.length;
  await Promise.all([tt.waitForURL(/hwork_teacher\.html/), tt.click('.chc button.redo')]);
  ok(dlg[0] && dlg[0].includes('초기화할까요') && dlg[0].includes(DB.sub.code), '제출 초기화 — 확인 창에 과제 이름');
  ok(DB.subDel && DB.subDel.length === 1 && DB.subDel[0].includes('id=eq.55'), '제출 초기화 — 그 제출만 DELETE');
  const rp = DB.calls.filter(c => c.fn === 'qa-post').pop();
  ok(rp && rp.r.q === '1' && rp.r.who === '선생님' && rp.r.body.includes('초기화'), '다시 입력 요청 — 초기화 전 답장 한 줄(슈톡 할 일 완료)');
  { const ra = DB.posts.filter(x => x.action === 'alimSend' && x.kind === 'hwork_reply' && x.items && x.items[0] && x.items[0].date === 'RS:55');
    ok(dlg[0].includes('알림톡') && ra.length === 1 && ra[0].items[0].who === '학생' && ra[0].items[0].vars.접근코드 === 'tok-kim' && dlg.some(m => m.includes('알림톡을 보냈어요')), '제출 초기화 — 학생에게 답장 안내 알림톡(열쇠 RS:제출번호)'); }
  ok(!DB.deletes.slice(del0).some(x => x.includes('sub_id=eq.55') && x.includes('who=eq.')), '다시 입력 요청 — 학생 글은 따로 지우지 않음(제출 삭제 cascade — 실패해도 대화가 남게)');
  await tt.close();
  // 정답 고치기 · 오류 문항 — 모두 정답으로 바꾸고 이미 낸 제출 다시 채점 (2026-11-28)
  { const tf = await ctx.newPage(); await tf.goto(U + 'hwork_result.html?sid=55&q=3'); await tf.waitForSelector('#rvq3 .qchk button.fx');
    const got0 = Number(DB.sub.got) || 0, ok0 = DB.sub.detail['3'].ok;
    await tf.click('#rvq3 .qchk button.fx'); await tf.waitForSelector('#fxBox [data-fxm="all"]');
    ok((await tf.textContent('#fxBox')).includes('지금 정답'), '정답 고치기 창 — 지금 정답');
    await tf.click('#fxBox [data-fxm="set"]'); await tf.click('#fxBox [data-fxn="5"]');
    ok(await tf.$('#fxBox [data-fxn="5"].on') !== null, '정답 고르기 — 번호 켜짐');
    await tf.click('#fxBox [data-fxm="all"]');
    const n0 = (DB.subPatch || []).length;
    await Promise.all([tf.waitForEvent('load'), tf.click('#fxGo')]);
    const sv = DB.posts.filter(x => x.action === 'saveHomework').pop();
    ok(sv && sv.data.items['3'].ans === '*', '정답 고치기 — 시트 saveHomework 에 모두 정답 *');
    ok(DB.hwPatch && DB.hwPatch.pop().data.items['3'].ans === '*', '정답 고치기 — 과제 사본도 *');
    const sp = (DB.subPatch || []).slice(n0).pop();
    ok(sp && sp.detail['3'].ok === true && (ok0 === true || sp.got === got0 + 1), '정답 고치기 — 제출 다시 채점(3번 정답·점수 +1)');
    await tf.close(); }
  // 학생이 다시 들어오면 하트 팝업 한 번
  S.checked = { '2': { at: '2026-11-17 21:00', by: '이현지' } }; S.done = { at: '2026-11-17 21:01', by: '이현지', note: '오답 이유를 잘 적었어요' }; S.seen = null;
  const sp = await ctx.newPage(); await sp.goto(U + 'hwork.html?sid=55&k=tok-kim'); await sp.waitForSelector('.hpop');
  ok((await sp.textContent('.hpop')).includes('이현지 선생님이 이 과제의 검사를 마쳤습니다') && (await sp.textContent('.hpop')).includes('오답 이유를 잘 적었어요'), '학생 — 하트 팝업(선생님 이름·한마디)');
  { const t = await sp.textContent('.hpop');
    ok(t.includes('과제 검사 완료') && t.includes('남은 오답이 1문항 있습니다') && t.includes('응원할게요') && !t.includes('고마워요') && (await sp.textContent('.hok')) === '확인했습니다', '학생 — 하트 팝업: 검사 완료·남은 오답·응원 문장·[확인했습니다] (' + t.replace(/\s+/g, ' ').slice(0, 160) + ')'); }
  ok(await sp.locator('.hpop .hb').count() >= 10, '하트가 팡팡');
  if (SHOT) { await sp.waitForTimeout(700); await sp.screenshot({ path: path.join(SHOT, 'heart-popup.png') }); }
  await sp.click('.hok');
  ok(DB.calls.some(c => c.fn === 'hwork_check_seen') && await sp.locator('.hpop').count() === 0, '닫으면 본 때를 적음');
  ok((await sp.textContent('#rvq2 .qh2')).includes('♥ 선생님 확인'), '학생 카드에도 ♥ 선생님 확인');
  await sp.reload(); await sp.waitForSelector('#rvq2'); await sp.waitForTimeout(600);
  ok(await sp.locator('.hpop').count() === 0, '한 번 본 팝업은 다시 안 뜸');
  await sp.close();
  // 주소 없이 — 답장 기다리는 질문 목록
  DB.qa = DB.qa.filter(m => m.id !== 3);
  DB.qa.push({ id: 2, sub_id: 56, q: '1', who: '학생', name: '이영희', body: '대기 질문', mine: '2', at: '2026-11-17T05:00:00Z', read_at: null, s: Object.assign({}, sub, { id: 56, name: '이영희', checked: {} }) });
  // [잘 고쳤습니다]로 확인한 질문은 목록에서 빠진다 (2026-12-17) — 확인이 마지막 학생 글 뒤면 처리됨, 앞이면 그대로 기다림
  DB.qa.push({ id: 90, sub_id: 58, q: '2', who: '학생', name: '확인됨', body: '확인한 질문', mine: '3', at: '2026-11-17T05:00:00Z', read_at: null, s: Object.assign({}, sub, { id: 58, name: '확인됨', checked: { '2': { at: '2026-11-17 14:05', by: '남주혜' } } }) });
  DB.qa.push({ id: 92, sub_id: 60, q: '0', who: '학생', name: '검사끝', body: '네', mine: '', at: '2026-11-17T05:00:00Z', read_at: null, s: Object.assign({}, sub, { id: 60, name: '검사끝', checked: {}, check_done: { at: '2026-11-17 14:30', by: '이수경' } }) });   // 과제 댓글 뒤 과제 검사 완료 → 빠짐 (2026-12-18)
  DB.qa.push({ id: 91, sub_id: 59, q: '2', who: '학생', name: '또물음', body: '확인 뒤 또 물음', mine: '3', at: '2026-11-17T06:00:00Z', read_at: null, s: Object.assign({}, sub, { id: 59, name: '또물음', checked: { '2': { at: '2026-11-17 14:05', by: '남주혜' } } }) });
  const tl = await ctx.newPage(); await tl.goto(U + 'hwork_result.html'); await tl.waitForSelector('.wl .wtool');
  { const ks = await tl.$$eval('.wl .wrow .row', els => els.map(e => e.getAttribute('data-wopen')));
    ok(!ks.includes('58|2') && ks.includes('59|2') && ks.includes('56|1'), '목록 — [잘 고쳤습니다] 뒤 질문은 빠지고, 확인 뒤 또 물은 질문은 남음'); }
  { const ks = await tl.$$eval('.wl .wrow .row', els => els.map(e => e.getAttribute('data-wopen'))); ok(!ks.includes('60|0'), '목록 — 과제 댓글은 [과제 검사 완료]가 마지막 학생 글 뒤면 빠짐'); }
  DB.qa = DB.qa.filter(m => m.id !== 90 && m.id !== 91 && m.id !== 92);
  await tl.reload(); await tl.waitForSelector('.wl .wtool');
  ok(await tl.locator('.wl .wrow').count() === 1 && (await tl.locator('.wl .wrow .row').getAttribute('data-wopen')) === '56|1', '목록 — 마지막 글이 학생인 질문만');
  // 수업에서 처리 · 완료 (2026-11-21) — 목록에서 바로: 1차 오답이면 클리어(via class)·선생님 확인·답장
  const keepSub = DB.sub; DB.sub = { id: 56, name: '이영희', code: '음운 1회', detail: { '1': { ok: false, type: 'choice5', mine: '2', ans: '1' }, '2': { ok: false, type: 'choice5', mine: '3', ans: '4' } }, review: {}, review_at: null, checked: {} };
  DB.subPatch = []; const qaBefore = DB.calls.filter(c => c.fn === 'qa-post').length;
  await tl.click('.wl .wrow .cls'); await tl.waitForFunction(() => !document.querySelector('.wl .wrow'));
  const cp = DB.subPatch[0], qp = DB.calls.filter(c => c.fn === 'qa-post').slice(qaBefore);
  ok(cp && cp.review['1'].cleared_at && cp.review['1'].via === 'class' && cp.review['1'].class_by === '이현지' && cp.checked['1'].by === '이현지' && !cp.review['2'] && !cp.review_at, '목록 [수업에서 처리 · 완료] — 1번만 클리어(via class)·확인, 2번이 남아 review_at 없음');
  ok(qp.length === 1 && qp[0].r[0].q === '1' && qp[0].r[0].who === '선생님' && qp[0].r[0].body.includes('수업 시간에'), '목록 [수업에서 처리 · 완료] — 「수업 시간에 직접 설명했어요.」 답장');
  ok((await tl.textContent('.wl')).includes('답장을 기다리는 질문이 없습니다'), '처리한 줄은 목록에서 빠짐');
  ok(await tl.locator('#genAll').count() === 1, '기다리는 질문이 없어도 [전체 답변 생성하기 · 서술형 첨삭 포함]이 보임');
  // 결과 화면 카드에서 — 남은 2번도 처리하면 오답하기 끝냄(review_at)
  DB.subPatch = [];
  const tc = await ctx.newPage(); await tc.goto(U + 'hwork_result.html?sid=56&q=2'); await tc.waitForSelector('#rvq2 .qchk .cls');
  await tc.click('#rvq2 .qchk .cls'); await tc.waitForFunction(() => !document.querySelector('#rvq2 .qchk .cls'));
  const cp2 = DB.subPatch[0];
  ok(cp2 && cp2.review['2'].via === 'class' && cp2.review['1'].via === 'class' && cp2.review_at && (await tc.textContent('#rvq2')).includes('수업에서 확인'), '결과 화면 카드 [수업에서 처리 · 완료] — 남은 오답이 없으면 review_at · 카드에 「클리어 · 수업에서 확인」');
  await tc.close(); DB.sub = keepSub;
  // 클로슈 답장 초안(2026-11-24, 리포트 092) — 답장 칸에 미리 채우고, 보내면 쓴 것으로 표시
  DB.sub = { id: 57, name: '박초안', code: '음운 1회', teacher: '이현지', detail: { '1': { ok: true, type: 'choice5', mine: '2', ans: '2' }, '2': { ok: false, type: 'choice5', mine: '3', ans: '4' } }, review: {}, review_at: null, checked: {} };
  DB.qa.push({ id: 70, sub_id: 57, q: '2', who: '학생', name: '박초안', body: '2번 왜 틀렸어요?', mine: '3', at: '2026-11-24T05:00:00Z', read_at: null, s: Object.assign({}, sub, { id: 57, name: '박초안', checked: {} }) });
  DB.drafts = [{ id: 1, sub_id: 57, q: '2', after_id: 70, kind: '초안', body: '클로슈가 쓴 답장 초안입니다.', note: '' }, { id: 2, sub_id: 57, q: '2', after_id: 60, kind: '초안', body: '옛 질문 초안', note: '' }];
  const tw = await ctx.newPage(); await tw.goto(U + 'hwork_result.html'); await tw.waitForSelector('.wl .wtool');
  ok((await tw.textContent('.wl')).includes('클로슈 초안 있음'), '질문 목록 — 초안이 있는 질문에 「클로슈 초안 있음」');
  // 목록에서 줄을 누르면 초안이 든 고치기 칸 → 고쳐 개별 발송
  await tw.click('.wl [data-wopen="57|2"]'); await tw.waitForSelector('.wl textarea[data-wk="57|2"]');
  ok(await tw.inputValue('.wl textarea[data-wk="57|2"]') === '클로슈가 쓴 답장 초안입니다.', '목록 — 줄을 누르면 클로슈 초안이 든 칸이 열림');
  // 펼친 질문에 문제·지문·정답 (2026-11-25 원장님 "문항에 해당하는 지문이 있을 때는 화면에서 확인할 수 있어야")
  await tw.waitForSelector('.wl details.wq[data-wq="57|2"] .wpas');
  ok((await tw.textContent('.wl details.wq[data-wq="57|2"] .wpas')).includes('지문 본문 글입니다') && (await tw.textContent('.wl details.wq[data-wq="57|2"] .gq .stem')) === '지문 세트 둘째 문항' && (await tw.textContent('.wl details.wq[data-wq="57|2"] summary')).includes('정답 4'), '목록 — 펼친 질문에 지문·문제·정답');
  ok(await tw.inputValue('.wl textarea[data-wk="57|2"]') === '클로슈가 쓴 답장 초안입니다.', '문제를 불러온 뒤에도 답장 칸 그대로');
  await tw.fill('.wl textarea[data-wk="57|2"]', '목록에서 고친 답장'); const qb = DB.calls.filter(c => c.fn === 'qa-post').length;
  await tw.click('.wl [data-wsend="57|2"]'); await tw.waitForFunction(() => !document.querySelector('.wl [data-wopen="57|2"]'));
  const lp = DB.calls.filter(c => c.fn === 'qa-post').slice(qb);
  ok(lp.length === 1 && lp[0].r.body === '목록에서 고친 답장' && lp[0].r.sub_id === 57 && (DB.draftPatch || []).some(x => x.rest.includes('id=eq.1') && x.b.used_at), '목록 — 개별 보내기: 고친 글이 가고 초안은 쓴 것으로, 줄이 빠짐');
  await tw.close();
  // 전체 발송 · 전체 답변 생성하기
  DB.qa.push({ id: 71, sub_id: 58, q: '1', who: '학생', name: '최하나', body: '1번?', mine: '1', at: '2026-11-24T06:00:00Z', read_at: null, s: Object.assign({}, sub, { id: 58, name: '김철수', ts: '2026-11-25 10:00', checked: {} }) });
  DB.qa.push({ id: 72, sub_id: 59, q: '3', who: '학생', name: '정두리', body: '3번?', mine: '1', at: '2026-11-24T06:01:00Z', read_at: null, s: Object.assign({}, sub, { id: 59, name: '정두리', ts: '2026-11-20 10:00', checked: {} }) });
  DB.drafts = [{ id: 3, sub_id: 58, q: '1', after_id: 71, kind: '초안', body: '하나 답장', note: '' }, { id: 4, sub_id: 59, q: '3', after_id: 72, kind: '확인 필요', body: '참고', note: '정답 의심' }];
  DB.draftPatch = []; DB.posts = [];
  const ta = await ctx.newPage(); await ta.goto(U + 'hwork_result.html'); await ta.waitForSelector('#sendAll');
  ok((await ta.textContent('#sendAll')).includes('초안 1개'), '전체 발송 버튼 — 정답 확인 필요는 세지 않음');
  const wOrd = () => ta.evaluate(() => [...document.querySelectorAll('.wl .row[data-wopen]')].map(e => e.getAttribute('data-wopen')));
  await ta.evaluate(() => { try { localStorage.removeItem('hw_wl_sort'); } catch (e) {} });
  let wo = await wOrd();
  ok(wo.indexOf('58|1') < wo.indexOf('59|3') && (await ta.textContent('.wl')).includes('제출 2026-11-25 10:00'), '질문 목록 — 기본은 최근 제출순(제출 시각 표시)');
  await ta.click('.wsort button:nth-child(2)'); wo = await wOrd();
  ok(wo.indexOf('59|3') < wo.indexOf('58|1'), '질문 목록 — [최근 질문순]으로 바꾸기');
  await ta.click('.wsort button:nth-child(1)');
  const qb2 = DB.calls.filter(c => c.fn === 'qa-post').length;
  await ta.click('#sendAll'); await ta.waitForFunction(() => !document.querySelector('.wl [data-wopen="58|1"]'));
  const ap = DB.calls.filter(c => c.fn === 'qa-post').slice(qb2);
  ok(ap.length === 1 && ap[0].r.body === '하나 답장' && await ta.locator('.wl [data-wopen="59|3"]').count() === 1, '전체 발송 — 초안만 보내고 정답 확인 필요는 남김');
  // 답장 알림톡 자동 발송은 껐다(2026-12-03 원장님 — 채점·질문 확인에서 한꺼번에)
  await ta.waitForTimeout(400);
  ok(!DB.posts.some(x => x.action === 'alimSend') && !(await ta.locator('#wlAlim').count()), '전체 발송 — 답장 알림톡 자동 발송 없음 · 체크 칸 없음');
  // 질문 목록에도 [답장 알림톡 n건] (2026-12-04 원장님 "여기에 알림톡 버튼")
  await ta.waitForFunction(() => /답장 알림톡 [1-9]\d*건/.test((document.getElementById('rplAlim') || {}).textContent || ''));
  await ta.click('#rplAlim'); await ta.waitForFunction(() => { const x = document.getElementById('hwa'); return x && !/불러오는 중/.test(x.textContent); });
  ok((await ta.textContent('#hwa')).includes('김철수') && (await ta.textContent('#hwa')).includes('답장'), '질문 목록 — [답장 알림톡] 누르면 답장 안내 창(답장 받은 학생)');
  await ta.evaluate(() => { const x = document.getElementById('hwa'); if (x) x.remove(); });
  // 목록 전체 치우기 (2026-12-04)
  await ta.click('#clrAll'); await ta.waitForFunction(() => !document.querySelector('.wl [data-wopen]'));
  const clp = (DB.draftPost || []).slice(-1)[0];
  ok(clp && clp.rest.includes('on_conflict=sub_id,q,after_id') && clp.b.some(x => x.sub_id === 59 && x.after_id === 72) && clp.b.every(x => x.note === '목록에서 치움' && x.dismissed_at) && !DB.calls.slice(qb2).some(c => c.fn === 'qa-post' && c.r.sub_id === 59), '목록 전체 치우기 — 질문 글은 두고 치움 표시만(학생에게 답장 없음)');
  await ta.reload(); await ta.waitForSelector('.wl');
  ok(!(await ta.locator('.wl [data-wopen="59|3"]').count()), '목록 전체 치우기 — 새로고침해도 다시 안 나옴');
  DB.draftPost = [];
  // 한 줄만 답장 없이 빼기 (2026-12-18 원장님 "답을 할 필요가 없어 초안 지우기를 눌렀는데 리스트에서 사라지지 않네요")
  await ta.reload(); await ta.waitForSelector('.wl [data-wopen="59|3"]');
  await ta.click('.wl [data-wopen="59|3"]'); await ta.waitForSelector('.wl [data-wskip="59|3"]');
  const qb3 = DB.calls.filter(c => c.fn === 'qa-post').length;
  await ta.click('.wl [data-wskip="59|3"]'); await ta.waitForFunction(() => !document.querySelector('.wl [data-wopen="59|3"]'));
  const skp = (DB.draftPost || []).slice(-1)[0];
  ok(skp && skp.b.length === 1 && skp.b[0].sub_id === 59 && skp.b[0].note === "목록에서 치움" && skp.b[0].dismissed_at && DB.calls.filter(c => c.fn === 'qa-post').length === qb3, '[답장 없이 목록에서 빼기] — 그 줄만 치움 표시, 학생에게 답장 없음');
  await ta.reload(); await ta.waitForSelector('.wl');
  ok(!(await ta.locator('.wl [data-wopen="59|3"]').count()), '[답장 없이 목록에서 빼기] — 새로고침해도 다시 안 나옴');
  DB.draftPost = [];
  // 다시 입력하기 요청 — 목록에서 바로 제출 초기화 (2026-12-20 원장님)
  { const sv = DB.sub; DB.sub = Object.assign({}, sv, { id: 61, name: '다시요청', code: sv.code, ts: '2026-12-20 02:25', got: 1, total: 3 });
    DB.qa.push({ id: 95, sub_id: 61, q: '1', who: '학생', name: '다시요청', body: '[다시 입력하기 요청] 2번을 잘못 눌렀어요', mine: '', at: '2026-12-20T02:25:00Z', read_at: null, s: Object.assign({}, sv, { id: 61, name: '다시요청', checked: {} }) });
    await ta.reload(); await ta.waitForSelector('.wl [data-wopen="61|1"]');
    ok(await ta.locator('.wl .wrow:has([data-wopen="61|1"]) .cls.rdo').count() === 1 && !(await ta.locator('.wl .wrow:has([data-wopen="61|1"]) .cls:not(.rdo)').count()), '질문 목록 — 다시 입력하기 요청 줄에 [요청대로 제출 초기화](수업에서 처리 대신)');
    const d0 = (DB.subDel || []).length, q0 = DB.calls.filter(c => c.fn === 'qa-post').length;
    await ta.click('.wl .wrow:has([data-wopen="61|1"]) .cls.rdo'); await ta.waitForFunction(() => !document.querySelector('.wl [data-wopen="61|1"]'));
    const pst = DB.calls.filter(c => c.fn === 'qa-post').slice(q0);
    ok((DB.subDel || []).length === d0 + 1 && DB.subDel.slice(-1)[0].includes('id=eq.61') && pst.length === 1 && pst[0].r.sub_id === 61 && pst[0].r.who === '선생님', '[요청대로 제출 초기화] — 답장 한 줄 남긴 뒤 그 제출 삭제, 목록에서 빠짐');
    DB.qa = DB.qa.filter(m => m.sub_id !== 61); DB.sub = sv; }
  // 목록에서 연 채점 화면 — 같은 탭 · 뒤로 가기는 질문 목록 (2026-12-20 원장님 "뒤로 가기 버튼이 없어")
  { await ta.reload(); await ta.waitForSelector('.wl [data-wopen]'); const k = await ta.getAttribute('.wl [data-wopen]', 'data-wopen'); await ta.click('.wl [data-wopen="' + k + '"]');
    const a = ta.locator('.wl .wact a').first(); ok(!(await a.getAttribute('target')) && (await a.getAttribute('href')).includes('from=wl'), '질문 목록 — 채점 화면 링크는 같은 탭(from=wl)');
    await ta.goto(U + 'hwork_result.html?sid=' + DB.sub.id + '&q=1&from=wl'); await ta.waitForSelector('#backList');
    ok((await ta.textContent('#backList')).includes('답장을 기다리는 질문') && /hwork_result\.html/.test(await ta.getAttribute('#backList', 'href')), '목록에서 연 채점 화면 — 맨 위 [← 답장을 기다리는 질문]'); }
  await ta.goto(U + 'hwork_result.html'); await ta.waitForSelector('.wl');
  DB.reqFail = 1;   // 구글 서버가 처음엔 오류 화면 → 다시 보내 성공(2026-12-10)
  await ta.click('#genAll'); await ta.waitForFunction(() => (document.getElementById('wmsg') || {}).textContent.includes('요청했어요'), null, { timeout: 15000 });
  ok(DB.posts.filter(x => x.action === 'editReqAdd').length === 2, '전체 답변 생성하기 — 서버 오류 화면이면 다시 보냄');
  const gp = DB.posts.find(x => x.action === 'editReqAdd');
  ok(gp && gp.screen === 'H WORK 답장 초안' && gp.writer === '이현지', '전체 답변 생성하기 — 수정 요청함에 「H WORK 답장 초안」 요청');
  ok(gp && /photos/.test(gp.text) && /서술형 첨삭/.test(gp.text), '전체 답변 생성하기 — 서술형 첨삭(photos)도 함께 요청');
  await ta.close();
  DB.qa = DB.qa.filter(m => !(m.who === '선생님' && m.sub_id === 57)); DB.draftPatch = [];
  DB.drafts = [{ id: 1, sub_id: 57, q: '2', after_id: 70, kind: '초안', body: '클로슈가 쓴 답장 초안입니다.', note: '' }];
  const tdr = await ctx.newPage(); await tdr.goto(U + 'hwork_result.html?sid=57&q=2'); await tdr.waitForSelector('#rvq2 textarea[data-rin]');
  ok(await tdr.inputValue('#rvq2 textarea[data-rin="2"]') === '클로슈가 쓴 답장 초안입니다.' && (await tdr.textContent('#rvq2 .dft')).includes('클로슈 초안'), '결과 화면 — 마지막 학생 글에 맞는 초안만 답장 칸에 미리 채움 · 안내 줄');
  // 카드를 접었다 펴면(화면 안에서 다시 그림) 초안이 그대로 — 2026-11-25 원장님 캡처: 초안 안내 줄만 있고 칸이 비어 있었다
  await tdr.click('#rvq2 [data-rv-tog]'); await tdr.waitForFunction(() => !document.querySelector('#rvq2 textarea[data-rin]'));
  await tdr.click('#rvq2 [data-rv-tog]'); await tdr.waitForSelector('#rvq2 textarea[data-rin]');
  ok(await tdr.inputValue('#rvq2 textarea[data-rin="2"]') === '클로슈가 쓴 답장 초안입니다.', '결과 화면 — 카드를 접었다 펴도 초안이 답장 칸에 그대로');
  await tdr.fill('#rvq2 textarea[data-rin="2"]', '고치는 중');
  await tdr.click('#rvq2 [data-rv-tog]'); await tdr.click('#rvq2 [data-rv-tog]'); await tdr.waitForSelector('#rvq2 textarea[data-rin]');
  ok(await tdr.inputValue('#rvq2 textarea[data-rin="2"]') === '고치는 중', '결과 화면 — 고치던 글도 접었다 펴면 그대로');
  await tdr.fill('#rvq2 textarea[data-rin="2"]', '선생님이 고친 답장'); await tdr.click('#rvq2 [data-send="2"]');
  await tdr.waitForFunction(() => !document.querySelector('#rvq2 .dft'));
  const dp = (DB.draftPatch || []).find(x => x.b.used_at);
  ok(dp && dp.rest.includes('id=eq.1') && dp.b.used_by === '이현지' && DB.calls.filter(c => c.fn === 'qa-post').pop().r.body === '선생님이 고친 답장', '보내면 고친 글이 답장으로 가고 초안은 쓴 것으로(used_at·used_by)');
  await tdr.close(); DB.sub = keepSub; DB.drafts = [];

  // ── 4. 이미 낸 교재 과제(SHUEGUK REAL, 068) — 같은 화면이 교재 모양(.rq)으로 ──
  RS_MODE = true; S.review = {}; S.msgs = [];
  const rctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await rctx.route('**/*', rt => { const r = rt.request(), u = r.url(); if (u.startsWith(U)) return rt.continue(); return fake(rt, u, r.method(), r.postData()); });
  const rs = await rctx.newPage(); const rdlg = []; rs.on('dialog', d => { rdlg.push(d.message()); d.accept(); }); const rerr = []; rs.on('pageerror', e => rerr.push(e.message));
  await rs.goto(U + 'hwork.html?c=' + encodeURIComponent('[모의고사 문법] 음운 1회') + '&t=' + encodeURIComponent('이현지') + '&nm=' + encodeURIComponent('김철수') + '&sc=' + encodeURIComponent('화정고') + '&gr=' + encodeURIComponent('고1'));
  await rs.waitForSelector('#dndBox'); await rs.click('.dnd-go');
  if (await rs.locator('#qmode [data-qm="paper"]').count()) await rs.click('#qmode [data-qm="paper"]');
  ok(await rs.locator('#qwrap .gqp .rq').count() === 1 && (await rs.locator('#qwrap .gqp .prng').textContent()) === '[1~2]', '교재 — 지문 한 번 [1~2]');
  ok(await rs.locator('#q1 .rq .stem').isVisible() && await rs.locator('#q1 .gq').count() === 0, '교재 — 문제가 교재 모양(.rq)');
  ok(await rs.locator('#q1 .rq .bogi .bl').isVisible(), '교재 — 〈보기〉 상자');
  ok((await rs.locator('#qwrap .gqp .oh').evaluate(e => e.dataset.oh || e.textContent)) === '말ᄊᆞ미' && (await rs.locator('#qwrap .gqp .oh').evaluate(e => getComputedStyle(e).fontFamily)).includes('Noto Sans CJK KR'), '옛한글 낱말만 옛한글 글꼴(.oh)로 · 원문은 data-oh');
  // 자료에 처음부터 든 <span class="oh"> 도 완성 글자로 (2026-12-06 — 문항 은행 지문)
  await rs.evaluate(() => { const d = document.createElement('div'); d.className = 'gq'; d.id = 'ohpre'; d.innerHTML = '<p>두 눈썹 <span class="oh">ᄒᆡᆫ</span> 터리</p>'; document.body.appendChild(d); });
  await rs.waitForTimeout(300);
  const ohp = await rs.evaluate(() => { const e = document.querySelector('#ohpre .oh'); return { o: e.dataset.oh, t: e.textContent.codePointAt(0), f: getComputedStyle(e).fontFamily }; });
  ok(ohp.o === 'ᄒᆡᆫ' && ohp.t >= 0xF0000 && /^"?ShuegukOHP/.test(ohp.f), '자료에 든 span.oh 도 완성 글자 · ShuegukOHP 글꼴이 gbank.css 보다 먼저');
  await rs.evaluate(() => document.getElementById('ohpre').remove());
  await rs.click('#q1 .choices button:nth-child(2)'); await rs.click('#q2 .choices button:nth-child(1)'); await rs.click('#q3 .choices button:nth-child(3)');
  if (SHOT) await rs.screenshot({ path: path.join(SHOT, 'real-student-solve.png'), fullPage: true });
  ok(await rs.evaluate(() => document.documentElement.scrollWidth <= 391), '교재 학생 풀이 화면 — 휴대폰 가로 넘침 없음 (' + await rs.evaluate(() => document.documentElement.scrollWidth) + ')');
  await rs.click('#submit'); await rs.waitForSelector('#rvq2');
  ok(rdlg.some(m => m.includes('3번은 오류 문항이라 어떤 답이든 정답으로 처리됩니다')), '교재 — 제출할 때 오류 문항(3번) 안내');
  ok(await rs.evaluate(() => document.documentElement.scrollWidth <= 391), '교재 학생 결과 화면 — 휴대폰 가로 넘침 없음');
  if (SHOT) await rs.screenshot({ path: path.join(SHOT, 'real-student-result.png'), fullPage: true });
  ok((await rs.locator('#rvq2 .hid').textContent()).includes('클리어'), '교재 — 틀린 문항 정답 잠김');
  if (!(await rs.locator('#rvq1 .cmp').count())) await rs.click('#rvq1 [data-rv-tog]');
  ok((await rs.locator('#ex1 button').textContent()) === '정답 보기', '교재 — 맞힌 문항 정답 보기 버튼');
  await rs.click('#ex1 button'); await rs.waitForSelector('#ex1 .expl');
  const ex = await rs.locator('#ex1 .expl').textContent();
  ok(ex.includes('정답 ②') && ex.includes('해설은 없어요'), '교재 — 정답만, 해설 없음 안내');
  globalThis.SRC_EXPL = true;
  await rs.evaluate(() => qaExpl(1)); await rs.waitForFunction(() => (document.querySelector('#ex1 .expl') || {}).textContent && document.querySelector('#ex1 .expl').textContent.includes('교재 해설 문장'));
  const ex2 = await rs.locator('#ex1 .expl').textContent();
  ok(ex2.includes('교재 해설 문장') && await rs.locator('#ex1 .expl div').filter({ hasText: '① 오답 하나' }).count() === 1 && !ex2.includes('해설은 없어요'), '교재 해설 있음 — 해설·오답 해설 줄 나눔 (075)');
  globalThis.SRC_EXPL = false;
  if (SHOT) await rs.screenshot({ path: path.join(SHOT, 'real-student-qa.png') });
  ok(!rerr.length, '교재 학생 화면 오류 없음 ' + rerr.join(' | '));
  DB.sub = Object.assign({}, sub, { id: 77, code: 'SHUEGUK REAL 내신 기출 문장 1권(기본·실력) 01 문장 성분 · 기본' });
  DB.qa = [{ id: 11, sub_id: 77, q: '2', who: '학생', name: '김철수', body: '교재 질문', mine: '1', at: '2026-11-17T06:10:00Z', read_at: null, s: DB.sub }];
  const rt2 = await ctx.newPage(); const rterr = []; rt2.on('pageerror', e => rterr.push(e.message));
  await rt2.goto(U + 'hwork_result.html?sid=77&q=2'); await rt2.waitForSelector('#rvq2 .rvthr');
  ok((await rt2.locator('#rvq2 .rq .stem').textContent()) === '교재 문항 2', '결과 화면 — 교재 문제');
  ok(await rt2.locator('#rvq2 .rq .cn.ok').count() === 1 && (await rt2.locator('#rvq2 .rq .cn.ok').textContent()) === '3', '결과 화면 — 교재 정답 ③ 표시');
  ok(DB.calls.some(c => c.fn === 'src' && c.rest.includes(encodeURIComponent('문장 1권'))), '결과 화면 — 과제 이름으로 원문 찾음');
  ok(await rt2.locator('#rvq2 .rq .psg').count() === 1, '결과 화면 — 교재 지문');
  ok(await rt2.locator('#rvq2 details.expl').count() === 1 && (await rt2.locator('#rvq2 details.expl').textContent()).includes('교사 해설 글') && await rt2.locator('#rvq2 details.expl div').count() === 3, '결과 화면 — 교재 해설 보기(해설 + 오답 해설 두 줄, 075)');
  ok(DB.calls.some(c => c.fn === 'src' && c.rest.includes('expl,wrong')), '결과 화면 — 해설 칸까지 읽음');
  if (SHOT) await rt2.screenshot({ path: path.join(SHOT, 'real-teacher-result.png') });
  // 정답·해설 고치기 — 정답은 그대로 두고 해설만 고치면 다시 채점 없이 원문 해설만 바뀜 (2026-11-28)
  if (await rt2.$('#rvq2 .qchk button.fx')) {
    await rt2.click('#rvq2 .qchk button.fx'); await rt2.waitForSelector('#fxExpl');
    ok((await rt2.inputValue('#fxExpl')).includes('교사 해설 글') && await rt2.$('#fxWrong') !== null, '정답·해설 고치기 — 지금 해설·오답 해설 칸');
    await rt2.fill('#fxExpl', '고친 해설 글'); const nsub = (DB.subPatch || []).length;
    await rt2.click('#fxGo'); await rt2.waitForTimeout(400);
    const sp = (DB.srcPatch || []).pop();
    ok(sp && sp.b.expl === '고친 해설 글' && !('ans' in sp.b) && sp.rest.includes('no=eq.2'), '해설만 고치기 — 원문 해설 PATCH(정답 그대로)');
    ok((DB.subPatch || []).length === nsub, '해설만 고치기 — 다시 채점 안 함');
  } else ok(false, '정답·해설 고치기 버튼');
  ok(!rterr.length, '교재 결과 화면 오류 없음 ' + rterr.join(' | '));
  // 검사 기록 — 맞힌 수 · A·B·C·F (2026-12-09, 리포트 103)
  globalThis.MARK_MODE = true; DB.qa = [];
  DB.sub = { id: 88, teacher: '이현지', code: 'wkly shueguk 고1 1호 · DAY01 · 복습', name: '김철수', school: '화정고', grade: '고1', ts: '2026-12-09 15:00', got: 0, total: 0,
    detail: { '1': { ok: null, type: 'essay', mine: '(사진 답안)', ans: '1) 가' }, '2': { ok: null, type: 'essay', mine: '(사진 답안)', ans: '예시' } }, review: {}, review_at: null, checked: {}, marks: {} };
  DB.drafts = [{ id: 501, sub_id: 88, q: '2', after_id: -9, kind: '초안', body: '첨삭 초안 글', note: '', mark: 'B' },
    { id: 502, sub_id: 88, q: '1', after_id: -2000000000, kind: '초안', body: '직접 입력 첨삭 글', note: '', mark: '14/16' }];
  const mk = await ctx.newPage(); const mkerr = []; mk.on('pageerror', e => mkerr.push(e.message));
  await mk.goto(U + 'hwork_result.html?sid=88&q=2'); await mk.waitForSelector('#rvq2 .mked');
  ok(await mk.locator('#rvq2 .mked button').count() === 4 && (await mk.locator('#rvq2 .mksug').textContent()).includes('B'), 'A·B·C·F 버튼 + 클로슈 제안 B');
  ok(!(DB.subPatch || []).some(x => x.marks), '제안만으로는 저장 안 함');
  await mk.locator('#rvq2 .mked button', { hasText: 'B' }).click(); await mk.waitForTimeout(300);
  { const lp = (DB.subPatch || []).filter(x => x.marks).pop(); ok(lp && lp.marks['2'].v === 'B' && lp.marks['2'].by, 'B 누름 — marks[2] = B · 선생님 이름'); }
  ok(await mk.locator('#rvq2 .mked button.on').count() === 1 && await mk.locator('#rvq2 .mkl').count() === 1, '누른 버튼 표시 · 검사 기록 줄');
  // 답장을 보내면 클로슈 제안 등급도 함께 기록 (2026-12-11 원장님 — 선생님은 읽고 고쳐 보내기만)
  DB.sub.marks = {}; DB.drafts = [{ id: 503, sub_id: 88, q: '2', after_id: -9, kind: '초안', body: '첨삭 초안 글', note: '', mark: 'A' }];
  await mk.goto(U + 'hwork_result.html?sid=88&q=2'); await mk.waitForSelector('#rvq2 textarea[data-rin="2"]');
  ok((await mk.locator('#rvq2 .dft').textContent()).includes('검사 기록 A도 함께 저장'), '초안 안내 — 보내면 검사 기록도 함께');
  ok((await mk.inputValue('#rvq2 textarea[data-rin="2"]')) === '첨삭 초안 글', '답장 칸에 초안');
  await mk.fill('#rvq2 textarea[data-rin="2"]', '선생님이 고친 첨삭'); const nqa = (DB.qaPost || []).length;
  DB.sub.marks = Object.assign({}, DB.sub.marks || {}, { '9': { v: 'C', by: '다른 탭', at: '2026-12-11 20:00' } });   // 화면을 연 뒤 다른 탭이 남긴 기록
  await mk.click('#rvq2 [data-send="2"]'); await mk.waitForTimeout(600);
  { const lp = (DB.subPatch || []).filter(x => x.marks).pop(); ok(lp && lp.marks['2'].v === 'A' && lp.marks['2'].by, '보내기 — 검사 기록 A 저장'); ok(lp && lp.marks['9'] && lp.marks['9'].v === 'C', '보내기 — 다른 탭에서 남긴 기록은 지우지 않음(서버에서 다시 읽음)'); }
  ok(JSON.stringify(DB.qaPost || DB.qa || []).includes('선생님이 고친 첨삭'), '보내기 — 고친 글이 답장으로');
  // 첨삭 네 칸 모양 (2026-12-11 원장님)
  DB.qa = [{ id: 950, sub_id: 88, q: '2', who: '선생님', name: '이현지', at: '2026-12-11T13:00:00Z', read_at: null, mine: '', body: '1. 사진 답안 복원\n화자의 마음을 ( )로 고백한다.\n\n2. 평가: B\n\n3. 상세 평가\n· 유형 판단 ○: 밝혔습니다.\n· 근거 제시 △(일부): 하나만 옮겼습니다.\n· 마지막 줄의 ( ) 부분은 글씨를 알아볼 수 없어 평가하지 못했습니다.\n\n4. 선생님의 조언\n· 또박또박 써 보세요.\n· 근거를 두 개 옮겨 보세요.' }];
  DB.drafts = [];
  await mk.goto(U + 'hwork_result.html?sid=88&q=2'); await mk.waitForSelector('#rvq2 .fb', { timeout: 8000 }).catch(() => {});
  ok((await mk.locator('#rvq2 .fb .gb').textContent().catch(() => '')) === 'B' && await mk.locator('#rvq2 .fb .cr').count() === 2 && await mk.locator('#rvq2 .fb .mk.t').count() === 1, '첨삭 모양 — 등급 배지 B · 기준 2줄(○·△)');
  ok(await mk.locator('#rvq2 .fb .ans .bl').count() === 1 && await mk.locator('#rvq2 .fb .warn').count() === 1 && await mk.locator('#rvq2 .fb .adv li').count() === 2, '첨삭 모양 — ( ) 칠함 · 글씨 안내 · 조언 2줄');
  if (process.env.SHOT) await mk.locator('#rvq2').screenshot({ path: process.env.SHOT + '/fb-card.png' });
  { const h = await mk.evaluate(() => RV.fbHtml('2. 평가: B\n\n3. 상세 평가\n· 한 문단 쓰기 △(일부): 한 문장뿐입니다.\n\n4. 선생님의 조언\n· 첫째, 고치십시오.\n예: 나는 학교에 갔습니다.\n· 둘째, 더 쓰세요.'));
    ok(/<b>한 문단 쓰기 <span class="pn">\(일부\)<\/span><\/b>/.test(h), '첨삭 모양 — 기호 뒤 괄호 설명도 보임');
    ok(/<li>첫째, 고치십시오\.<br>예: 나는 학교에 갔습니다\.<\/li><li>둘째/.test(h), '첨삭 모양 — 조언 아래 덧붙인 줄은 그 항목 안에 순서대로'); }
  await mk.locator('#rvq2 [data-rv-tog]').first().click(); await mk.waitForTimeout(300);
  ok(await mk.locator('#rvq2 .in .fb .gb').count() === 1 && !/2\. 평가/.test(await mk.locator('#rvq2 .in').innerText().catch(() => '')), '접힌 카드 미리보기도 첨삭 모양(글 그대로 아님)');
  DB.sub.marks = { '2': { v: 'B', by: '이현지', at: '2026-12-09 15:00' } }; DB.qa = []; DB.drafts = [{ id: 502, sub_id: 88, q: '1', after_id: -2000000000, kind: '초안', body: '직접 입력 첨삭 글', note: '', mark: '14/16' }];
  await mk.goto(U + 'hwork_result.html?sid=88&q=1'); await mk.waitForSelector('#rvq1 .mked input', { timeout: 8000 }).catch(() => {});
  ok((await mk.locator('#rvq1 .dft').textContent().catch(() => '')).includes('직접 입력한 답') && (await mk.locator('#rvq1 .mksug').textContent().catch(() => '')).includes('14/16'), '직접 입력 답 첨삭 초안 + 클로슈 제안 14/16');
  if (await mk.locator('#mkn1').count()) {
    await mk.fill('#mkn1', '17'); await mk.locator('#rvq1 .mked button').click(); await mk.waitForTimeout(200);
    ok(!(DB.subPatch || []).some(x => x.marks && x.marks['1']), '맞힌 수가 칸 수보다 크면 막음');
    await mk.fill('#mkn1', '12'); await mk.locator('#rvq1 .mked button').click(); await mk.waitForTimeout(300);
    { const lp = (DB.subPatch || []).filter(x => x.marks).pop(); ok(lp && lp.marks['1'].v === '12/16' && lp.marks['2'].v === 'B', '맞힌 수 12/16 기록 · B 유지'); }
  } else ok(false, '맞힌 수 칸');
  ok(!mkerr.length, '검사 기록 화면 오류 없음 ' + mkerr.join(' | '));
  // 질문 목록 안에 '서술형 채점을 기다리는 답안' (2026-12-12 원장님 "이 리스트에서 보여야 해요")
  DB.sub.marks = {}; DB.drafts = [{ id: 504, sub_id: 88, q: '2', after_id: -9, kind: '초안', body: '첨삭', note: '', mark: 'A' }];
  await mk.goto(U + 'hwork_result.html'); await mk.waitForSelector('.wl .wtool');
  { const t = await mk.textContent('.wl'); ok(/서술형 채점을 기다리는 답안 1개/.test(t) && t.includes('김철수') && t.includes('사진 첨삭 초안 · 제안 A') && t.includes('답장을 기다리는 질문은 없습니다'), '질문 목록 안에 서술형 채점 대기 답안 — 학생·초안·제안 등급'); }
  if (SHOT) await mk.screenshot({ path: path.join(SHOT, 'essay-list.png') });
  ok((await mk.getAttribute('.wl .wph a.row', 'href')).includes('sid=88&q=2'), '줄을 누르면 그 답안 채점 화면');
  DB.drafts = []; await mk.goto(U + 'hwork_result.html'); await mk.waitForSelector('.wl .wtool');
  ok((await mk.textContent('.wl .wph')).includes('초안 만드는 중'), '초안이 아직 없는 사진 답안도 보임 — 초안 만드는 중');
  DB.drafts = [{ id: 505, sub_id: 88, q: '2', after_id: -9, kind: '확인 필요', body: '다시 올려 주세요', note: '', used_at: '2026-12-21T09:32:13Z' }];
  await mk.goto(U + 'hwork_result.html'); await mk.waitForSelector('.wl .wtool');
  ok(await mk.locator('.wl .wph').count() === 0, '마지막 사진에 답장을 보낸 답안은 목록에서 빠짐(학생 차례)');
  DB.drafts = [{ id: 505, sub_id: 88, q: '2', after_id: -8, kind: '확인 필요', body: '다시 올려 주세요', note: '', used_at: '2026-12-21T09:32:13Z' }];
  await mk.goto(U + 'hwork_result.html'); await mk.waitForSelector('.wl .wtool');
  ok((await mk.textContent('.wl .wph').catch(() => '')).includes('초안 만드는 중'), '답장 뒤 새 사진이 올라오면 다시 보임');
  DB.drafts = [];
  DB.sub.marks = { '2': { v: 'A', by: '이현지' } }; await mk.goto(U + 'hwork_result.html'); await mk.waitForSelector('.wl .wtool');
  ok(await mk.locator('.wl .wph').count() === 0, '검사 기록을 남기면 목록에서 빠짐');
  // 서술형 차례 검토 (2026-12-23 원장님 "서술형 검토하고 다음 검토하는 프로세스가 불편해")
  DB.sub.marks = {}; DB.qa = []; DB.subPatch = []; DB.draftPatch = []; DB.draftPost = []; DB.drafts = [{ id: 506, sub_id: 88, q: '2', after_id: -9, kind: '초안', body: '차례 검토 초안', note: '근거 하나 빠짐', mark: 'A' }];
  await mk.goto(U + 'hwork_result.html'); await mk.waitForSelector('.wl .wph .rvwgo', { timeout: 8000 });
  await mk.click('.wl .wph .rvwgo'); await mk.waitForSelector('#rvwT', { timeout: 8000 });
  ok((await mk.inputValue('#rvwT')) === '차례 검토 초안' && (await mk.textContent('.rvwtop')).includes('1 / 1'), '차례 검토 — 초안·진행 1 / 1');
  ok(await mk.locator('.rvwmk button.on', { hasText: 'A' }).count() === 1 && (await mk.textContent('.rvwr .dft')).includes('근거 하나 빠짐'), '차례 검토 — 제안 A 선택 · 초안 메모');
  await mk.click('.rvwr .dft'); await mk.keyboard.press('2');
  ok(await mk.locator('.rvwmk button.on', { hasText: 'B' }).count() === 1, '차례 검토 — 키보드 2 = B');
  await mk.fill('#rvwT', '고친 차례 첨삭'); await mk.click('#rvwSend'); await mk.waitForSelector('.rvwend', { timeout: 8000 });
  { const lp = (DB.subPatch || []).filter(x => x.marks).pop(); ok(lp && lp.marks['2'].v === 'B' && lp.marks['2'].by, '보내고 다음 — 검사 기록 B'); }
  ok(JSON.stringify(DB.qa).includes('고친 차례 첨삭') && (DB.draftPatch || []).some(x => x.rest.includes('id=eq.506') && x.b.used_at), '보내고 다음 — 답장 · 초안 보냄 표시');
  ok((await mk.textContent('.rvwend')).includes('1개를 보냈습니다'), '마지막 답안 뒤 끝 화면');
  await mk.click('.rvwend .go'); await mk.waitForSelector('.wl .wtool');
  DB.drafts = []; DB.sub.marks = {}; DB.qa = [];
  await mk.goto(U + 'hwork_result.html'); await mk.waitForSelector('.wl .wph .rvwgo', { timeout: 8000 });
  await mk.click('.wl .wph .rvwgo'); await mk.waitForSelector('#rvwT');
  ok((await mk.textContent('.rvwr .dft')).includes('아직 클로슈 초안이 없습니다'), '초안 없는 답안 — 안내');
  await mk.fill('#rvwT', '직접 쓴 첨삭'); await mk.keyboard.press('Control+Enter'); await mk.waitForSelector('.rvwend', { timeout: 8000 });
  ok((DB.draftPost || []).some(x => x.b.after_id === -9 && x.b.used_at && x.b.made_by === '이현지'), '초안 없이 보내면 보낸 기록 줄(마지막 사진 열쇠)을 남겨 목록에서 빠짐');
  ok(!mkerr.length, '차례 검토 오류 없음 ' + mkerr.join(' | '));
  globalThis.MARK_MODE = false;
  await b.close(); srv.close();
  console.log(`통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(1); });
