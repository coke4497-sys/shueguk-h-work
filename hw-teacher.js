/* H WORK 선생님별 화면 (2026-11-21 원장님 "H work 를 강사별로 분리해서 보고 싶어요 … 본인의 카드를 누르고 들어가면 각자의 h work 기능이 시작되게")
 * 허브 H WORK 메뉴에서 선생님 카드를 누르면 각 화면 주소에 ?t=선생님 이 붙는다.
 * 이 조각은 ① 그 선생님으로 강사 칸을 고정(HWT.lock)하고 ② 화면 사이 링크에 ?t= 를 이어 붙인다.
 * ?t= 가 없으면(옛 주소·즐겨찾기) 아무것도 하지 않는다 — 예전처럼 강사를 고른다. */
(function(){
  var t = '';
  try { t = (new URLSearchParams(location.search).get('t') || '').trim().slice(0, 40); } catch(e){}
  var tn = /(선생님|대표님)$/.test(t) ? t : t + ' 선생님';   // '박언호대표님'에는 '선생님'을 붙이지 않는다
  var HUB = 'https://coke4497-sys.github.io/shueguk-hub/hwork.html';
  function withT(url){
    if (!t || !url) return url;
    try {
      var u = new URL(url, location.href);
      if (!/\/(shueguk-hub\/hwork|shueguk-h-work\/(homework_key|hwork_assign|hwork_status|hwork_teacher|hwork_result|retest_make))\.html$/.test(u.pathname)) return url;
      u.searchParams.set('t', t);
      return u.href;
    } catch(e){ return url; }
  }
  function badge(el){
    if (!el || !el.parentNode || el.parentNode.querySelector('.hwt-badge')) return;
    var b = document.createElement('div');
    b.className = 'hwt-badge';
    b.style.cssText = 'margin-top:6px;font-size:.8rem;color:#6B5B7B;';
    b.innerHTML = '';
    b.appendChild(document.createTextNode(tn + '의 H WORK입니다. 다른 선생님은 '));
    var a = document.createElement('a'); a.href = HUB; a.textContent = 'H WORK 메뉴'; a.style.color = '#6B5B7B';
    b.appendChild(a); b.appendChild(document.createTextNode('에서 고르세요.'));
    el.parentNode.insertBefore(b, el.nextSibling);
  }
  /* 강사 칸(select·input)을 그 선생님으로 고정한다. 바꿨으면 true. */
  function lock(el){
    if (!t || !el) return false;
    if (el.tagName === 'SELECT'){
      var has = false;
      for (var i = 0; i < el.options.length; i++) if (el.options[i].value === t) has = true;
      if (!has){ var o = document.createElement('option'); o.value = t; o.textContent = t; el.appendChild(o); }
      el.value = t;
    } else {
      el.value = t; el.readOnly = true;
    }
    el.disabled = el.tagName === 'SELECT';
    el.title = tn + '의 H WORK — 다른 선생님은 H WORK 메뉴에서 고르세요';
    badge(el);
    return true;
  }
  /* 담당 강사가 이 선생님인가 — 강사 칸이 빈 옛 배정·과제는 이수경 선생님 것으로 본다(교사 화면들과 같은 규칙) */
  /* wkly shueguk 주간지 과제는 그 학년 선생님 모두에게 보인다 (2026-12-05 원장님 "각 학년 선생님들께도 보여야" · "2027 기준")
   * 2027 시간표 계획의 학년 담당 — 고3 본원 · 고2 민초센터 · 고1 화정센터 · 중3 정리정독. 도래울센터 남주혜는 아래 CENTER(그 센터에서 수업하는 학생만).
   * 선생님이 바뀌면 이 표만 고친다. */
  var WKLY_GRADE = {
    '고3': ['이수경', '배선주', '우현정'],
    '고2': ['김현지', '김덕기', '이한슬'],
    '고1': ['김지원', '이승연', '김사명'],
    '중3': ['이은지', '박예솔'],
    '중2': ['박예솔'],   // 2026-12-16 원장님
    '중1': ['박예솔']
  };
  /* 센터 담당 — 그 센터에서 수업하는 학생만 본다 (2026-12-17 원장님 "도래울센터 학생만 남주혜선생님에게 뜨도록"
   * → "다른 선생님에게는 도래울센터 학생이 뜨지 않아야 · 저를 제외하고 본인의 센터학생만 관리" → "학생이 수업하는 장소를 보면 구분이 분명합니다")
   * 센터 학생 = 시간표(tt_classes, '이 주만' w* 제외) 반 위치가 그 센터인 반의 명단에 있는 학생. 명단 이름은 학생정보와 이름이 꼭 같은 한 명에만 잇고,
   * 제출·명단 학생과는 이름 + 학교로 맞춘다(학교가 다른 학생은 잇지 않는다). 그 학생은 센터 담당과 과제 주인(원장님)만 본다.
   * 페이지는 학생을 거르기 전에 HWT.loadCenters(읽기 함수)를 기다린다. 리포트 SQL 118 · tools/hwork_qa_draft.py 와 세 벌 — 고치면 함께. */
  var CENTER = { '도래울센터': ['남주혜'] };
  var CMAP = {}, cReady = null;
  function normNm(n){ return String(n || '').replace(/\(.*?\)/g, '').replace(/\s+/g, ''); }
  function normSch(x){ return String(x || '').replace(/\s+/g, '').replace(/고등학교$/, '고').replace(/중학교$/, '중'); }
  function loadCenters(get){
    if (cReady) return cReady;
    var locs = Object.keys(CENTER).map(encodeURIComponent).join(',');
    cReady = Promise.all([ get('/tt_classes?select=class_id,location,roster&location=in.(' + locs + ')&class_id=not.like.w*'),
                           get('/students?select=name,school,enrolled') ])
      .then(function(r){
        var by = {}; (r[1] || []).forEach(function(x){ var n = normNm(x.name); if (n) (by[n] = by[n] || []).push(x); });
        (r[0] || []).forEach(function(c){ String(c.roster || '').split(/\s+/).forEach(function(tk){
          var n = normNm(tk), m = by[n]; if (!n || !m || m.length !== 1) return;   // 같은 이름이 둘이면 잇지 않는다
          var k = n + '|' + normSch(m[0].school); (CMAP[k] = CMAP[k] || []); if (CMAP[k].indexOf(c.location) < 0) CMAP[k].push(c.location); }); });
        return CMAP; })
      .catch(function(e){ console.warn('센터 명단 읽기 실패', e); return CMAP; });
    return cReady;
  }
  /* 이 학생(이름·학교)을 맡은 센터 담당 선생님 — 센터 학생이 아니면 null */
  function centerTeachers(name, school){
    var ls = CMAP[normNm(name) + '|' + normSch(school)]; if (!ls) return null;
    var out = []; ls.forEach(function(l){ (CENTER[l] || []).forEach(function(n){ if (out.indexOf(n) < 0) out.push(n); }); });
    return out;
  }
  function centerStu(name, school){ return !!centerTeachers(name, school); }
  function isCenterTeacher(w){ return Object.keys(CENTER).some(function(l){ return CENTER[l].indexOf(w) >= 0; }); }
  /* 그 학년 학생을 볼 수 있는 선생님 모두(학년 담당 + 센터 담당) — 강사 고르기 목록용 */
  /* 원장님(이수경)은 출제자라 모든 주간지 제출을 그대로 본다(mine 의 x === t). */
  function gradeTeachers(k){
    var out = (WKLY_GRADE[k] || []).slice();
    Object.keys(CENTER).forEach(function(l){ CENTER[l].forEach(function(n){ if (out.indexOf(n) < 0) out.push(n); }); });
    return out;
  }
  function wklyGrade(code){
    var m = String(code || '').match(/^\s*wkly\s+shueguk\s+(고[1-3]|중[1-3])/i);
    return m ? m[1] : '';
  }
  /* 이 선생님(who, 없으면 ?t=)이 그 학년 주간지를 함께 보는가 */
  function wklyShared(code, who){
    var w = String(who || t || '').trim(), g = wklyGrade(code);
    return !!(w && g && (WKLY_GRADE[g] || []).indexOf(w) >= 0);
  }
  /* 그 학년 주간지 과제를 고르고 미리 볼 수 있는가 — 센터 담당도(학생은 gradeShared 로 따로 거른다) */
  function wklyView(code, who){
    var w = String(who || t || '').trim(), g = wklyGrade(code);
    return wklyShared(code, w) || !!(w && g && isCenterTeacher(w));
  }
  /* 학생 H WORK = 그 학년 담당 선생님 모두에게 (2026-12-16 원장님 "학생의 h work는 각 학년 담당 선생님께 보이도록")
   * 학년 담당 표는 위 WKLY_GRADE 그대로. 학생 학년은 2027 학년도 기준으로 맞춘다 — 학년도는 12/14(월)에 바뀌었으므로
   * 그 전에 낸 제출의 학년('고2')은 한 학년 올려 본다(→ 고3). 재원 명단('2027 고등 1학년')은 그대로. */
  var YEAR_FROM = '2026-12-14';
  var LADDER = ['초4','초5','초6','중1','중2','중3','고1','고2','고3'];
  function gradeKey(g){
    var x = String(g || '').replace(/\s+/g, '');
    var m = x.match(/(초|중|고)[등학교]*(\d)/);
    return m ? m[1] + m[2] : '';
  }
  /* 제출 시각 → 한국 날짜 'yyyy-MM-dd'. 시트 예비 경로는 'Thu Dec 10 2026 …' 꼴이라 날짜로 읽는다(Codex 검토) */
  function ymdOf(ts){
    var s = String(ts || '').trim(); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    var d = new Date(s); if (isNaN(d)) return '';
    var k = new Date(d.getTime() + 9 * 3600e3); return k.toISOString().slice(0, 10);
  }
  function stuGrade(g, ts){
    var k = gradeKey(g); if (!k) return '';
    if (/^\d{4}/.test(String(g || '').trim())) return k;          // '2027 고등 1학년' — 이미 학년도가 붙은 값
    if (ts && ymdOf(ts) && ymdOf(ts) < YEAR_FROM){ var i = LADDER.indexOf(k); return i >= 0 && i + 1 < LADDER.length ? LADDER[i + 1] : ''; }
    return k;
  }
  /* 이 선생님(who, 없으면 ?t=)이 그 학년 담당인가 */
  function gradeShared(grade, ts, who, school, name){
    var w = String(who || t || '').trim(); if (!w) return false;
    var cs = name !== undefined ? centerTeachers(name, school) : null;
    if (cs) return cs.indexOf(w) >= 0;   // 센터 학생은 그 센터 담당만 — 학년 담당 선생님에게는 보이지 않는다
    var k = stuGrade(grade, ts);
    return !!(k && (WKLY_GRADE[k] || []).indexOf(w) >= 0);
  }
  /* 원장님은 다른 선생님이 낸 과제라도 중등 학생 것은 모두 본다 (2026-12-27 원장님 "중등 과제가 저에게 안 떠서" · "저에게 뜨도록") —
   * 학년은 stuGrade 로 맞춘 값(중1~중3)만. 고등은 원래 원장님이 낸 과제라 그대로다. */
  var HEAD = '이수경';
  function headSees(grade, ts, who){
    return String(who || t || '').trim() === HEAD && /^중/.test(stuGrade(grade, ts));
  }
  /* 과제 주인이 아닌 선생님이 이 학생을 볼 수 있는가 — 센터 학생이면 그 센터 담당만 (2026-12-17) */
  function stuOk(owner, name, school, who){
    var w = String(who || t || '').trim(), x = String(owner || '').trim() || '이수경';
    var cs = centerTeachers(name, school);
    return !w || w === HEAD || x === w || !cs || cs.indexOf(w) >= 0;
  }
  function mine(teacher, code, grade, ts, school, name){
    if (!t) return true;
    var x = String(teacher || '').trim() || '이수경';
    if (x === t || (grade !== undefined && headSees(grade, ts))) return true;
    if (name !== undefined && centerStu(name, school)) return !!wklyGrade(code) && gradeShared(grade, ts, null, school, name);   // 센터 학생은 그 센터 담당만
    return wklyShared(code) || (grade !== undefined && !!wklyGrade(code) && gradeShared(grade, ts, null, school));   // 학년 담당 공유는 주간지 과제만 (2026-12-16)
  }
  function fixLinks(){
    if (!t) return;
    var tg = document.querySelector('.tagline');   // 머리 제목 옆 '이수경 선생님' 알약
    if (tg && !tg.querySelector('.hwt-pill')){
      var p = document.createElement('span'); p.className = 'hwt-pill';
      p.style.cssText = 'display:inline-block;margin-left:8px;padding:2px 10px;border-radius:999px;background:#EDE4F4;color:#6B5B7B;font:600 .78rem "Gowun Dodum",sans-serif;vertical-align:middle;';
      p.textContent = tn; tg.appendChild(p);
    }
    var as = document.querySelectorAll('a[href]');
    for (var i = 0; i < as.length; i++){ var h = as[i].getAttribute('href'); var n = withT(h); if (n !== h) as[i].setAttribute('href', n); }
  }
  /* 과제 묶음 — 주간지는 '고3 1호', 그 밖은 '' (2026-12-16 원장님 "고3 1주차 과제만 보고 싶어요") */
  function setOf(code){
    var m = String(code || '').match(/^\s*wkly\s+shueguk\s+(고[1-3]|중[1-3])\s*(\d+)\s*호/i);
    return m ? m[1] + ' ' + Number(m[2]) + '호' : '';
  }
  function setLabel(k){ var m = String(k).match(/(\d+)호$/); return k + (m ? ' · 정규 ' + m[1] + '주차' : ''); }
  /* 이전 과제(12/14 개편 전에 낸 것 + 입학 테스트) — 이름으로 가린다. 새로 내는 과제는 이름이 wkly 가 아니어도 지금 과제다
   * (2026-12-27 — 중등 '4일 어휘 완성'·'겨울방학 중3 …'이 '이전 과제'로 숨겨졌다). OLD_Q 는 같은 규칙의 조회 조건 — 고치면 함께. */
  var OLD_RE = /shuefit|^\s*SHUEGUK REAL|^\s*\[(지필 워크북|모의 기말)\]|^\s*입학 테스트/i;
  var OLD_Q = ['*shuefit*', 'SHUEGUK REAL*', '[지필 워크북]*', '[모의 기말]*', '입학 테스트*'].map(function(x){ return '&code=not.ilike.' + encodeURIComponent(x); }).join('');
  function oldTask(code){ return OLD_RE.test(String(code || '')); }
  /* 고른 묶음에 드는가 — '' 전체 · 'wkly' 지금 과제(주간지 + 새로 낸 과제) · 'etc' 주간지 아닌 과제 · '고3 1호' */
  function setOk(sel, code){ if(!sel) return true; var k = setOf(code); return sel === 'etc' ? !k : sel === 'wkly' ? !oldTask(code) : k === sel; }
  /* 묶음 드롭다운 옵션 — codes 에 있는 묶음만, 학년·호 순 */
  function setOpts(codes, cur){
    var ks = {}, etc = false; (codes || []).forEach(function(c){ var k = setOf(c); if(k) ks[k] = 1; else etc = true; });
    var L = Object.keys(ks).sort(function(a, b){ var A = a.match(/(.)(\d) (\d+)/), B = b.match(/(.)(\d) (\d+)/);
      return (A[1] === B[1] ? 0 : (A[1] === '고' ? -1 : 1)) || (B[2] - A[2]) || (B[3] - A[3]); });
    var o = '<option value="wkly"' + (cur === 'wkly' ? ' selected' : '') + '>지금 과제만 (이전 과제 숨김)</option><option value=""' + (cur === '' ? ' selected' : '') + '>전체 과제 (이전 과제 포함)</option>' + L.map(function(k){ return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>주간지 ' + setLabel(k) + '</option>'; }).join('');
    if(etc) o += '<option value="etc"' + (cur === 'etc' ? ' selected' : '') + '>주간지 아닌 과제</option>';
    return o;
  }
  window.HWT = { t: t, headSees: headSees, oldTask: oldTask, OLD_Q: OLD_Q, setOf: setOf, setOk: setOk, setOpts: setOpts, lock: lock, mine: mine, wklyShared: wklyShared, wklyView: wklyView, stuOk: stuOk, centerStu: centerStu, centerTeachers: centerTeachers, loadCenters: loadCenters, gradeTeachers: gradeTeachers, gradeShared: gradeShared, stuGrade: stuGrade, wklyGrade: wklyGrade, WKLY_GRADE: WKLY_GRADE, url: withT, menu: function(){ return withT(HUB); }, fixLinks: fixLinks };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fixLinks); else fixLinks();
})();
