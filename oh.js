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
  // 그래도 아이폰(사파리)은 웹 글꼴로도 자모를 모으지 못했다(2026-12-04 원장님 "여전히 해결이 안됐어요").
  // 그래서 문항 자료에 실제로 나오는 옛한글 글자 묶음을 미리 완성 글자로 그려 둔 글꼴 ShuegukOHP(assets/fonts, 보조 PUA U+F0000~)를 만들고,
  // 글꼴을 받은 뒤 .oh 안의 묶음을 그 글자로 바꿔 보여 준다(원문은 data-oh, 복사하면 원문으로). 목록에 없는 묶음은 ShuegukOH 로 조합.
  // 목록·글꼴은 tools/oh_font.py 로 다시 만든다(새 옛한글 자료를 올리면).
  var CL='가ᇙ|가ᇝ|가ᇧ|거ᇧ|겨ᇰ|고ᇙ|고ᇦ|고ᇰ|구ᇚ|그ᇙ|그ᇝ|그ᇟ|그ᇫ|기ᇧ|ᄀᆔ|ᄀᆞ|ᄀᆞᆫ|ᄀᆞᆮ|ᄀᆞᆯ|ᄀᆞᆳ|ᄀᆞᆷ|ᄀᆞᆺ|ᄀᆞᇀ|ᄀᆞᇫ|ᄀᆡ|ᄀᆡᆺ|꾸ᇢ|꾸ᇦ|나ᇙ|나ᇚ|나ᇫ|녀ᇅ|뇌ᇰ|누ᇇ|누ᇈ|누ᇦ|뉘|니ᇙ|니ᇝ|니ᇫ|니ᇰ|ᄂᆞ|ᄂᆞᆨ|ᄂᆞᆫ|ᄂᆞᆯ|ᄂᆞᆰ|ᄂᆞᆳ|ᄂᆞᆶ|ᄂᆞᆷ|ᄂᆞᇎ|ᄂᆞᇗ|ᄂᆞᇙ|ᄂᆡ|ᄂᆡᆼ|다ᇧ|다ᇰ|댜ᇰ|더ᇦ|뎌ᇰ|도ᇦ|도ᇰ|되ᇰ|두ᇢ|두ᇰ|듀ᇰ|드ᇰ|ᄃᆞ|ᄃᆞᆨ|ᄃᆞᆫ|ᄃᆞᆮ|ᄃᆞᆯ|ᄃᆞᆰ|ᄃᆞᆲ|ᄃᆞᆶ|ᄃᆞᆷ|ᄃᆞᆺ|ᄃᆞᇙ|ᄃᆡ|ᄃᆡᆫ|ᄃᆡᆺ|따ᇙ|또ᇢ|ᄄᆞ|라ᇦ|라ᇫ|라ᇰ|려ᇢ|려ᇦ|로ᇰ|류ᇢ|르ᇝ|ᄅᆞ|ᄅᆞᆫ|ᄅᆞᆯ|ᄅᆞᆳ|ᄅᆞᆶ|ᄅᆞᆷ|ᄅᆞᆸ|ᄅᆞᆺ|ᄅᆞᇗ|ᄅᆞᇛ|ᄅᆞᇜ|ᄅᆞᇝ|ᄅᆡ|ᄅᆡᆯ|마ᇇ|마ᇰ|모ᇝ|ᄆᆞ|ᄆᆞᆫ|ᄆᆞᆮ|ᄆᆞᆯ|ᄆᆞᆰ|ᄆᆞᆺ|ᄆᆞᆾ|ᄆᆡ|ᄆᆡᆨ|ᄆᆡᆼ|ᄆᆡᆽ|ᄆᆡᇰ|바ᇧ|보ᇝ|부ᇢ|부ᇫ|부ᇰ|브ᇙ|브ᇫ|빌|ᄇᆞ|ᄇᆞᆫ|ᄇᆞᆯ|ᄇᆞᆰ|ᄇᆞᆲ|ᄇᆞᇫ|ᄇᆡ|ᄇᆡᆨ|ᄇᆡᆺ|뼈ᇰ|사ᇙ|새ᇰ|샤ᇙ|샤ᇰ|서ᇧ|셔ᇰ|셰ᇰ|소ᇇ|수ᇰ|슈ᇰ|스ᇙ|스ᇰ|시ᇙ|ᄉᆈ|ᄉᆔ|ᄉᆔᆼ|ᄉᆞ|ᄉᆞᆫ|ᄉᆞᆯ|ᄉᆞᆱ|ᄉᆞᆲ|ᄉᆞᆶ|ᄉᆞᆷ|ᄉᆞᆸ|ᄉᆞᆺ|ᄉᆞᆼ|ᄉᆞᇕ|ᄉᆞᇝ|ᄉᆞᇦ|ᄉᆡ|ᄉᆡᆨ|ᄉᆡᆯ|ᄉᆡᆷ|ᄉᆡᆼ|ᄉᆡᇰ|ᄉퟂ|쎠ᇰ|ᄊᆞ|ᄊᆞᆯ|ᄊᆞᆷ|ᄊᆞᆸ|ᄊᆡ|앒|아ᇆ|아ᇇ|아ᇡ|아ᇫ|야ᇰ|어ᇆ|어ᇦ|에ᇰ|여ᇆ|여ᇇ|여ᇫ|오ᇙ|우ᇫ|으ᇫ|이ᇰ|ᄋᆞ|ᄋᆞᆫ|ᄋᆞᆯ|ᄋᆞᆳ|ᄋᆞᆶ|ᄋᆞᆷ|ᄋᆞᆸ|ᄋᆞᇙ|ᄋᆡ|자ᇇ|자ᇝ|자ᇰ|쟈ᇰ|저ᇫ|져ᇰ|졔ᇰ|조ᇰ|죠ᇰ|주ᇫ|쥬ᇰ|즈ᇫ|즈ᇰ|지ᇫ|ᄌᆔ|ᄌᆞ|ᄌᆞᆨ|ᄌᆞᆫ|ᄌᆞᆯ|ᄌᆞᆷ|ᄌᆞᆸ|ᄌᆞᆺ|ᄌᆞᆼ|ᄌᆞᇦ|ᄌᆡ|ᄌᆡᆼ|ᄍᆞᆼ|처ᇫ|추ᇢ|ᄎᆔᆼ|ᄎᆞ|ᄎᆞᆫ|ᄎᆞᆯ|ᄎᆞᆷ|ᄎᆞᆺ|ᄎᆡ|ᄎᆡᆨ|코ᇙ|코ᇰ|쿼ᇙ|ᄏᆞ|ᄏᆞᆮ|ᄏᆡ|트ᇙ|ᄐᆞ|ᄐᆞᆨ|ᄐᆞᆫ|ᄐᆞᆯ|ᄐᆞᆰ|ᄐᆡ|ᄐᆡᆨ|파ᇧ|ᄑᆞ|ᄑᆞᆫ|ᄑᆞᆯ|ᄑᆡ|ᄑᆡᆫ|ᄑᆡᆺ|하ᇎ|허ᇰ|혀ᇰ|혜ᇰ|호ᇙ|후ᇍ|후ᇎ|ᄒᆈ|ᄒᆞ|ᄒᆞᆨ|ᄒᆞᆫ|ᄒᆞᆯ|ᄒᆞᆰ|ᄒᆞᆶ|ᄒᆞᆷ|ᄒᆞᇙ|ᄒᆡ|ᄒᆡᆫ|ᄒᆡᆺ|ᄒᆡᆼ|ᄒᆡᇰ|ᄘᅠ|ᄝᅵ|ᄠᅡ|ᄠᅥ|ᄠᅦ|ᄠᅱ|ᄠᅳ|ᄠᅳᆫ|ᄠᅳᆮ|ᄠᅳᆳ|ᄠᅳᆺ|ᄠᅴ|ᄠᅵ|ᄠᆞ|ᄠᆡ|ᄡᅢ|ᄡᅥ|ᄡᅧ|ᄡᅩ|ᄡᅮ|ᄡᅮᆷ|ᄡᅮᆺ|ᄡᅮᆾ|ᄡᅮᇙ|ᄡᅳ|ᄡᅳᆫ|ᄡᅳᆯ|ᄡᅳᇙ|ᄡᅵ|ᄡᅵᆺ|ᄡᆞ|ᄡᆞᆯ|ᄡᆞᆳ|ᄢᅢ|ᄢᅦ|ᄢᅮ|ᄢᅮᆯ|ᄢᅳ|ᄢᅳᆯ|ᄢᅳᆷ|ᄢᅴ|ᄢᅵ|ᄣᅢ|ᄣᆞ|ᄧᅡᆨ|ᄧᅩ|ᄧᅩᆨ|ᄧᅩᆫ|ᄧᅬ|ᄧᆞ|ᄩᅥ|ᄩᅱ|ᄩᆞ|ᄩᆞᆫ|ᄫᅡ|ᄫᅡᆫ|ᄫᅡᆯ|ᄫᅡᆺ|ᄫᅢᆺ|ᄫᅥ|ᄫᅥᆷ|ᄫᅦᆺ|ᄫᅩ|ᄫᅩᆫ|ᄫᅩᆯ|ᄫᅮ|ᄫᅳ|ᄫᅳᆫ|ᄫᅳᆯ|ᄫᅵ|ᄫᆞ|ᄫᆞᆫ|ᄫᆞᆯ|ᄫᆞᇙ|ᄫᆡ|ᄭᅡ|ᄭᅥ|ᄭᅥᆯ|ᄭᅦ|ᄭᅩ|ᄭᅩᆺ|ᄭᅬ|ᄭᅮ|ᄭᅮᆯ|ᄭᅮᆷ|ᄭᅲᆷ|ᄭᅳ|ᄭᅳᆯ|ᄭᅳᆺ|ᄭᅳᇀ|ᄭᅴ|ᄭᅵ|ᄭᅵᆫ|ᄭᆞ|ᄭᆞᆯ|ᄭᆡ|ᄯᅡ|ᄯᅡᆺ|ᄯᅡᇂ|ᄯᅢ|ᄯᅥ|ᄯᅥᆨ|ᄯᅥᆫ|ᄯᅦ|ᄯᅩ|ᄯᅩᆼ|ᄯᅱ|ᄯᅳᆮ|ᄯᅳᆷ|ᄯᅳᆺ|ᄯᆞ|ᄯᆞᆯ|ᄲᅡ|ᄲᅡᆯ|ᄲᅡᆷ|ᄲᅢ|ᄲᅣᆷ|ᄲᅧ|ᄲᅨ|ᄲᅩ|ᄲᅩᆼ|ᄲᅮ|ᄲᅮᆫ|ᄲᅮᆯ|ᄲᅳ|ᄲᅳᆯ|ᄲᅵ|ᄲᆞ|ᄲᆞᆯ|ᄶᅡᆨ|ᄶᅩ|ᄶᅩᆺ|ᄶᆞ|ᅀᅡ|ᅀᅢ|ᅀᅥ|ᅀᅥᆷ|ᅀᅥᆸ|ᅀᅥᇰ|ᅀᅦ|ᅀᅧᆫ|ᅀᅩ|ᅀᅩᆷ|ᅀᅮ|ᅀᅮᆫ|ᅀᅮᆷ|ᅀᅳ|ᅀᅳᆨ|ᅀᅳᆫ|ᅀᅳᆯ|ᅀᅳᆷ|ᅀᅴ|ᅀᅵ|ᅀᅵᆫ|ᅀᅵᆯ|ᅀᆞ|ᅀᆞᆫ|ᅀᆞᆯ|ᅀᆞᆳ|ᅀᆞᆶ|ᅀᆞᆷ|ᅀᆞᆸ|ᅀᆞᇦ|ᅀᆡ|ᅇᅧ|ᅇᅵ|ᅌᅥ|ᅌᅥᆺ|ᅌᅥᆼ|ᅌᅦ|ᅌᅩ|ᅌᅩᆯ|ᅌᅩᆼ|ᅌᅪᆼ|ᅌᅯᆫ|ᅌᅱᆼ|ᅌᅳ|ᅌᅳᆫ|ᅌᅳᆯ|ᅌᅴ|ᅌᅵ|ᅌᅵᆺ|ᅌᆞ|ᅌᆞᆯ|ᅌᆡ|ᅐᅵᇫ|ᅘᅡᆸ|ᅘᅡᆼ|ᅘᅧ|ᅘᅧᆯ|ᅘᅮᇢ|ᅘᅰᆼ|ᅘᅵᆼ|ᅘᆒᆼ|ᅙᅡᆫ|ᅙᅳᆷ|ᅙᅵᆫ|ᅟᅫᆻ|ᅟᅵᆫ|ᅟᅵᇰ|ᅟힰ|ᅟힵ|거ᇦ|나ᇚ|누ᇇ|니ᇝ|다ᇧ|다ᇰ|듀ᇰ|따ᇙ|부ᇢ|샤ᇰ|셔ᇰ|슈ᇰ|스ᇰ|시ᇙ|아ᇇ|자ᇇ|져ᇰ|조ᇰ|쥬ᇰ|즈ᇰ|지ᇫ|코ᇰ|호ᇙ|후ᇎ'.split('|'), MAP={}, REV={};
  CL.forEach(function(c,i){ var p=String.fromCodePoint(0xF0000+i); MAP[c]=p; REV[p]=c; });
  var RXC=new RegExp(CL.slice().sort(function(a,b){return b.length-a.length;}).join('|'),'g'), RXR=/[\uDB80-\uDBBF][\uDC00-\uDFFF]/g, READY=false;
  // 목록에 없는 묶음은 통째로 남긴다 — 앞부분만 목록과 맞는 'ᄀᆞᆸ'을 'ᄀᆞ'(완성 글자)+'ᆸ'으로 쪼개면 받침이 홀로 남아 깨진다(Codex 검토).
  // 맞은 자리 바로 앞이 초성이거나(묶음 한가운데에서 시작 — 앞이 중성·종성이면 앞 묶음이 끝난 것이라 바꾼다) 바로 뒤가 중성·종성(묶음이 더 이어짐)이면 바꾸지 않는다.
  var JLV=/[\u1100-\u115F\uA960-\uA97F]/, JVT=/[\u1160-\u11FF\uD7B0-\uD7FF]/;
  function whole(s,o,m){ return !JVT.test(s.charAt(o+m.length)) && !(o>0 && JLV.test(s.charAt(o-1))); }
  function conv(sp){ if(!READY||!sp||sp.dataset.oh!=null) return; var s=sp.textContent, t=s.replace(RXC,function(m,o){ return whole(s,o,m)?MAP[m]:m; }); if(t!==s){ sp.dataset.oh=s; sp.textContent=t; } }
  function back(s){ return s.replace(RXR,function(m){ return REV[m]||m; }); }
  var pfUrl=me.replace(/oh\.js(\?.*)?$/,'assets/fonts/ShuegukOHP.woff2');
  var st=document.createElement('style');
  st.textContent='@font-face{font-family:"ShuegukOH";src:url("'+fontUrl+'") format("woff2");unicode-range:U+1100-11FF,U+A960-A97F,U+D7B0-D7FF,U+302E-302F,U+25CC;font-display:swap;}'+
    '@font-face{font-family:"ShuegukOHP";src:url("'+pfUrl+'") format("woff2");unicode-range:U+F0000-F0FFF;font-display:block;}'+
    '.oh,.gq .oh,.rq .oh{font-family:"ShuegukOHP","ShuegukOH","Noto Sans CJK KR","Noto Serif CJK KR","Source Han Sans K","Apple SD Gothic Neo","Malgun Gothic","맑은 고딕",sans-serif !important;}';
  (document.head||document.documentElement).appendChild(st);
  function fixText(t){
    var s=t.nodeValue, p=t.parentNode;
    if(!p||SKIP[p.nodeName]||(p.classList&&p.classList.contains('oh'))||!TEST.test(s)) return;
    var f=document.createDocumentFragment(), last=0, m; RUN.lastIndex=0;
    while((m=RUN.exec(s))){
      if(m.index>last) f.appendChild(document.createTextNode(s.slice(last,m.index)));
      var sp=document.createElement('span'); sp.className='oh'; sp.textContent=m[0]; conv(sp); f.appendChild(sp);
      last=m.index+m[0].length;
    }
    if(last<s.length) f.appendChild(document.createTextNode(s.slice(last)));
    p.replaceChild(f,t);
  }
  function walk(n){
    if(n.nodeType===3){ fixText(n); return; }
    if(n.nodeType!==1||SKIP[n.nodeName]) return;
    // 자료에 처음부터 <span class="oh"> 가 들어 있는 문항(문항 은행)도 완성 글자로 바꾼다 (2026-12-06 원장님 캡처 — 아이패드에서 'ㅇ☒')
    if(n.classList&&n.classList.contains('oh')){ conv(n); return; }
    if(n.querySelectorAll) Array.prototype.forEach.call(n.querySelectorAll('span.oh'), conv);
    if(!TEST.test(n.textContent||'')) return;
    var w=document.createTreeWalker(n,4,null), a=[], x;
    while((x=w.nextNode())) if(TEST.test(x.nodeValue)) a.push(x);
    a.forEach(fixText);
  }
  window.shuegukOH=walk;
  if(document.fonts&&document.fonts.load){
    document.fonts.load('16px "ShuegukOHP"', String.fromCodePoint(0xF0000)).then(function(fs){
      if(!fs||!fs.length) return; READY=true;
      Array.prototype.forEach.call(document.querySelectorAll('span.oh'), conv);
    }).catch(function(){});
  }
  document.addEventListener('copy', function(e){
    try{ var sel=String(window.getSelection()); RXR.lastIndex=0; if(!RXR.test(sel)) return; RXR.lastIndex=0;
      e.clipboardData.setData('text/plain', back(sel)); e.preventDefault(); }catch(x){}
  });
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
