// hw-teacher.js 규칙 검사 — 원장님 중등 과제 보기 · 이전 과제 가리기 (2026-12-27)
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'hw-teacher.js'), 'utf8');
function load(t){
  const el = () => ({ style: {}, appendChild(){}, querySelector(){ return null; }, setAttribute(){} });
  const loc = { search: t ? '?t=' + encodeURIComponent(t) : '', href: 'https://x/hwork_teacher.html', pathname: '/hwork_teacher.html', origin: 'https://x' };
  const w = { location: loc, URLSearchParams, URL, console, document: { readyState: 'complete', querySelector(){ return null; }, querySelectorAll(){ return []; }, createElement: el, addEventListener(){}, getElementById(){ return null; } } };
  w.window = w; vm.runInNewContext(src, w); return w.HWT;
}
let n = 0, bad = 0; const ok = (m, c) => { n++; if(!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const V = '4일 어휘 완성 Day 02', G = '겨울방학 중3 비문학 · DAY 01-1 카드 고르기', TS = '2026-12-26 15:08', W = 'wkly shueguk 고2 2호 · DAY01 · 01';
const L = load('이수경'), P = load('박예솔'), K = load('김현지');
ok('원장님 — 박예솔 중2 과제', L.mine('박예솔', V, '중2', TS, '화정중', '학생'));
ok('원장님 — 이은지 중3 과제', L.mine('이은지', G, '중3', TS, '화정중', '학생'));
ok('원장님 — 명단 학년 표기', L.headSees('2027 중등 1학년'));
ok('원장님 — 다른 선생님의 고등 과제는 그대로 안 보임', !L.mine('박예솔', '새 과제', '고2', TS, '화정고', '학생'));
ok('박예솔 — 본인 과제', P.mine('박예솔', V, '중2', TS, '화정중', '학생'));
ok('박예솔 — 이은지 과제는 그대로 안 보임', !P.mine('이은지', G, '중3', TS, '화정중', '학생'));
ok('김현지 — 중등 과제 안 보임', !K.mine('박예솔', V, '중2', TS, '화정중', '학생') && !K.headSees('중2', TS));
ok('김현지 — 고2 주간지는 그대로', K.mine('이수경', W, '고2', TS, '화정고', '학생'));
ok('지금 과제 — 새 중등 과제·주간지', [V, G, W].every(c => L.setOk('wkly', c)));
ok('지금 과제 — 이전 과제 숨김', ['Shuefit 독서: 가 · 01', '[1125]Shuefit 문법: 나', 'SHUEGUK REAL 내신 기출', '[지필 워크북] 로봇', '[모의 기말] 화정고2', '입학 테스트 · 중2'].every(c => !L.setOk('wkly', c)));
ok('다른 묶음 거르기 그대로', L.setOk('고2 2호', W) && !L.setOk('고2 1호', W) && L.setOk('etc', V) && !L.setOk('etc', W) && L.setOk('', 'Shuefit'));
console.log((n - bad) + '/' + n); process.exit(bad ? 1 : 0);
