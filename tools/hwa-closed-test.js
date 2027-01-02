// 마감 지난 과제의 미제출은 알림톡 창에서 빠지고, 오답하기 중은 남는다 (2027-01-02)
// LC_ALL=C.UTF-8 NODE_PATH=$(npm root -g) node tools/hwa-closed-test.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); let ok = 0, bad = 0;
  const t = (n, c) => { console.log((c ? 'OK ' : 'FAIL ') + n); c ? ok++ : bad++; };
  await p.route('**/*', r => r.request().url().startsWith('http://x/') ? r.fulfill({ body: '<!doctype html><body></body>', contentType: 'text/html' }) : r.abort());
  await p.goto('http://x/'); await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '..', 'hw-alim.js'), 'utf8') });
  const stu = n => ({ name: n, school: '가고', grade: '고1', code: 'k' + n, phone_student: '01011112222' });
  const r = await p.evaluate(() => { const s = n => ({ name: n, school: '가고', grade: '고1', code: 'k' + n, phone_student: '01011112222' });
    HWA.open([{ stu: s('가'), code: '1호 A', due: '2020-01-01', kind: 'none' }, { stu: s('나'), code: '1호 A', due: '2020-01-01', kind: 'ing' },
              { stu: s('다'), code: '2호 A', due: '2099-01-01', kind: 'none' }, { stu: s('라'), code: '2호 B', kind: 'none' },
              { stu: s('마'), code: '1호 A', due: '2020-01-01', kind: 'warn', task: 'x' }], '검사');
    return new Promise(res => setTimeout(() => { const h = document.getElementById('hwa');
      res({ sub: h.querySelector('.sub').textContent, names: [...h.querySelectorAll('.it .nm')].map(e => e.textContent) }); }, 300));
  }).catch(e => ({ err: String(e) }));
  console.log(JSON.stringify(r));
  t('마감 지난 미제출(가)·경고(마)는 빠짐', r.names && !r.names.some(n => /^[가마]/.test(n)));
  t('오답하기 중(나)·마감 전(다)·마감 없음(라)은 남음', r.names && ['나', '다', '라'].every(x => r.names.some(n => n.startsWith(x))));
  t('안내 줄에 뺀 건수', /미제출 2건/.test(r.sub || ''));
  console.log('통과 ' + ok + ' · 실패 ' + bad); await b.close(); process.exit(bad ? 1 : 0);
})();
