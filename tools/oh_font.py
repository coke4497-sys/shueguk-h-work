#!/usr/bin/env python3
# 옛한글 완성 글자 글꼴(assets/fonts/ShuegukOHP.woff2)과 oh.js 묶음 목록을 다시 만든다 (2026-12-04).
# 새 옛한글 자료(문항 은행·교재·Shuefit)를 올린 뒤 돌린다:
#   python3 tools/oh_font.py scan out.json          # 수파베이스 자료에서 옛한글 묶음 찾기(리포트 저장소 tools 필요, 클로슈 계정)
#   python3 tools/oh_font.py build NotoSansKR-Regular.otf out.json assets/fonts/ShuegukOHP.woff2
#   → oh.js 의 CL='…' 목록을 out.json 순서 그대로 '|'로 이어 바꾼다(순서 = 글자 번호 U+F0000+i — 바꾸면 글꼴도 다시).
# 원본 글꼴: https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/SubsetOTF/KR/NotoSansKR-Regular.otf (OFL)
# 필요: pip install uharfbuzz fonttools brotli
import json, re, sys
def scan(out):
    sys.path.insert(0, "../shueguk-report/tools")
    import hwork_qa_draft as D
    L='[ᄀ-ᅟꥠ-꥿]'; V='[ᅠ-ᆧힰ-ퟆ]'; T='[ᆨ-ᇿퟋ-ퟻ]'; M='[〮〯]'
    RX=re.compile('(?:%s+%s+%s*|[가-힣]%s+)%s?'%(L,V,T,T,M))
    srcs=[('gbank_items','*'),('gbank_passages','*'),('hwork_src_items','*'),('hwork_src_passages','*'),('reading_items','*'),('reading_passages','*'),('hwork_homeworks','*'),('hwork_qa','*')]
    found={}
    for t,c in srcs:
        try: rows=D.get_all('/%s?select=%s'%(t,c))
        except Exception as e: print(t,'ERR',str(e)[:100]); continue
        s=json.dumps(rows,ensure_ascii=False); n=0
        for m in RX.findall(s): found[m]=found.get(m,0)+1; n+=1
        print(t,len(rows),n)
    # stray jamo not matched
    json.dump(sorted(found),open(out,'w'),ensure_ascii=False)
    print('clusters',len(found))

def build(src, clfile, out):
    import uharfbuzz as hb
    from fontTools.ttLib import TTFont
    from fontTools.pens.t2CharStringPen import T2CharStringPen
    from fontTools.pens.transformPen import TransformPen
    from fontTools.fontBuilder import FontBuilder
    cl=json.load(open(clfile))
    blob=hb.Blob.from_file_path(src); face=hb.Face(blob); hf=hb.Font(face)
    ft=TTFont(src); gs=ft.getGlyphSet(); order=ft.getGlyphOrder(); upm=ft['head'].unitsPerEm
    names=['.notdef']; cs={}; adv={'.notdef':(upm,0)}; cmap={}; multi=[]
    p=T2CharStringPen(upm,gs); p.moveTo((0,0)); p.closePath(); cs['.notdef']=p.getCharString()
    for i,c in enumerate(cl):
        buf=hb.Buffer(); buf.add_str(c); buf.guess_segment_properties(); hb.shape(hf,buf,{})
        infos,pos=buf.glyph_infos,buf.glyph_positions
        pen=T2CharStringPen(0,gs); x=0
        for inf,ps in zip(infos,pos):
            g=order[inf.codepoint]
            gs[g].draw(TransformPen(pen,(1,0,0,1,x+ps.x_offset,ps.y_offset)))
            x+=ps.x_advance
        if len(infos)>2: multi.append((c,len(infos),x))
        n='oh%04d'%i; names.append(n); cs[n]=pen.getCharString(); adv[n]=(x,0); cmap[0xF0000+i]=n
    fb=FontBuilder(upm,isTTF=False); fb.setupGlyphOrder(names); fb.setupCharacterMap(cmap)
    fb.setupCFF('ShuegukOHP',{'FullName':'ShuegukOHP'},cs,{})
    fb.setupHorizontalMetrics(adv); hh=ft['hhea']; fb.setupHorizontalHeader(ascent=hh.ascent,descent=hh.descent)
    fb.setupNameTable({'familyName':'ShuegukOHP','styleName':'Regular'}); fb.setupOS2(sTypoAscender=hh.ascent,sTypoDescender=hh.descent,usWinAscent=hh.ascent,usWinDescent=-hh.descent); fb.setupPost()
    fb.font.flavor='woff2'; fb.save(out)
    print('glyphs',len(names)-1,'many-glyph clusters',len(multi)); print(multi[:15])

if __name__ == '__main__':
    if sys.argv[1] == 'scan': scan(sys.argv[2])
    else: build(*sys.argv[2:5])
