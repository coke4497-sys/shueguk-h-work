/* 지문 묶음 표시 — 연 앞 'A'·'B'·'㉠' 같은 글자를 그 연을 감싸는 대괄호로 그린다(2026-12-03 원장님 "문단 구분의 가시성").
 * 데이터는 <div class="psg"><b>A</b> 첫 줄<br>…</div> 그대로 두고 화면에서만 바꾼다(문제 화면·결과 화면·리테스트 인쇄).
 * innerHTML 로 다시 그려도 따라가게 MutationObserver 로 본다(oh.js 와 같은 방식). */
(function(){
  var css='.psg.brk{position:relative;margin-left:30px;border-left:2px solid #8db8ad}'
    +'.psg.brk::before{content:attr(data-b);position:absolute;left:-30px;top:50%;transform:translateY(-50%);width:22px;text-align:center;font-weight:700;font-family:"Gowun Dodum",sans-serif;color:#3d675d}'
    +'.psg.brk::after{content:"";position:absolute;left:-2px;top:0;bottom:0;width:7px;border-top:2px solid #8db8ad;border-bottom:2px solid #8db8ad;pointer-events:none}'
    +'.rq .psg.brk{margin-top:6px;margin-bottom:6px}';
  function style(){ if(document.getElementById('psgBrkCss')) return; var s=document.createElement('style'); s.id='psgBrkCss'; s.textContent=css; (document.head||document.documentElement).appendChild(s); }
  function fix(root){
    var list=(root.querySelectorAll?root.querySelectorAll('.psg:not(.brk)'):[]);
    for(var i=0;i<list.length;i++){
      var d=list[i], b=d.firstElementChild;
      if(!b||b.tagName!=='B'||d.firstChild!==b) continue;
      var t=(b.textContent||'').trim().replace(/^\[|\]$/g,'');
      if(!/^([A-Z]|[\u3260-\u327F])$/.test(t)) continue;
      d.classList.add('brk'); d.setAttribute('data-b',t); b.remove();
      if(d.firstChild&&d.firstChild.nodeType===3) d.firstChild.nodeValue=d.firstChild.nodeValue.replace(/^\s+/,'');
    }
  }
  function go(){ style(); fix(document); new MutationObserver(function(ms){ for(var i=0;i<ms.length;i++) for(var j=0;j<ms[i].addedNodes.length;j++){ var n=ms[i].addedNodes[j]; if(n.nodeType===1) fix(n.parentNode||n); } }).observe(document.body,{childList:true,subtree:true}); }
  window.PSGBRK={fix:fix};
  if(document.body) go(); else document.addEventListener('DOMContentLoaded',go);
})();
