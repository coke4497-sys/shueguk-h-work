/* 옛한글(중세 국어 — 아래아·반치음·옛이응·방점 등 조합형 자모)을 바르게 보이게 한다 (2026-11-17).
   고운 글꼴·구글 웹 글꼴은 조합형 자모를 한 글자로 모으지 못해 'ᄆᆞᆯ'처럼 풀려 보인다.
   옛한글이 든 낱말을 <span class="oh"> 로 감싸 기기 글꼴(애플 SD 고딕 Neo·Noto Sans CJK·맑은 고딕)로 그린다.
   화면이 innerHTML 로 새로 그릴 때마다 MutationObserver 가 다시 감싼다. */
(function(){
  var OH='[ᄀ-ᇿꥠ-꥿ힰ-퟿〮〯]';
  var TEST=new RegExp(OH), RUN=new RegExp('(?:[가-힣]|'+OH+')*'+OH+'(?:[가-힣]|'+OH+')*','g');
  var SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,OPTION:1,SELECT:1,TITLE:1};
  // 아이폰·맥 글꼴(애플 SD 고딕 Neo)은 조합형 자모를 모으지 못해 'ㄷ·'·네모로 보인다(2026-12-04 원장님 캡처).
  // 그래서 옛한글 자모만 남긴 Noto Sans CJK KR 조각(assets/fonts, 145KB, OFL)을 웹 글꼴로 먼저 쓴다 — 현대 한글은 다음 글꼴로 넘어간다.
  var me=document.currentScript&&document.currentScript.src||'https://coke4497-sys.github.io/shueguk-h-work/oh.js';
  var fontUrl=me.replace(/oh\.js(\?.*)?$/,'assets/fonts/NotoSansKR-OldHangul.woff2');
  var st=document.createElement('style');
  st.textContent='@font-face{font-family:"ShuegukOH";src:url("'+fontUrl+'") format("woff2");unicode-range:U+1100-11FF,U+A960-A97F,U+D7B0-D7FF,U+302E-302F,U+25CC;font-display:swap;}'+
    '.oh{font-family:"ShuegukOH","Noto Sans CJK KR","Noto Serif CJK KR","Source Han Sans K","Apple SD Gothic Neo","Malgun Gothic","맑은 고딕",sans-serif;}';
  (document.head||document.documentElement).appendChild(st);
  function fixText(t){
    var s=t.nodeValue, p=t.parentNode;
    if(!p||SKIP[p.nodeName]||(p.classList&&p.classList.contains('oh'))||!TEST.test(s)) return;
    var f=document.createDocumentFragment(), last=0, m; RUN.lastIndex=0;
    while((m=RUN.exec(s))){
      if(m.index>last) f.appendChild(document.createTextNode(s.slice(last,m.index)));
      var sp=document.createElement('span'); sp.className='oh'; sp.textContent=m[0]; f.appendChild(sp);
      last=m.index+m[0].length;
    }
    if(last<s.length) f.appendChild(document.createTextNode(s.slice(last)));
    p.replaceChild(f,t);
  }
  function walk(n){
    if(n.nodeType===3){ fixText(n); return; }
    if(n.nodeType!==1||SKIP[n.nodeName]||(n.classList&&n.classList.contains('oh'))) return;
    if(!TEST.test(n.textContent||'')) return;
    var w=document.createTreeWalker(n,4,null), a=[], x;
    while((x=w.nextNode())) if(TEST.test(x.nodeValue)) a.push(x);
    a.forEach(fixText);
  }
  window.shuegukOH=walk;
  function start(){
    walk(document.body);
    new MutationObserver(function(ms){
      ms.forEach(function(m){
        if(m.type==='characterData') fixText(m.target);
        else m.addedNodes.forEach(walk);
      });
    }).observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  if(document.body) start(); else document.addEventListener('DOMContentLoaded',start);
})();
