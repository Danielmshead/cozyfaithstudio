"""Generates the Takemi Studio logo, mark and inline partial (run from repo root)."""
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.varLib.instancer import instantiateVariableFont
import re
G="/usr/share/fonts/truetype/sand-box/google/"
def tp(path,axes,text,size,x0,y0,track=0):
    f=instantiateVariableFont(TTFont(path),axes); gs=f.getGlyphSet(); cm=f.getBestCmap(); s=size/f['head'].unitsPerEm; hm=f['hmtx']
    d=[];x=x0
    for ch in text:
        g=cm[ord(ch)]; p=SVGPathPen(gs); gs[g].draw(TransformPen(p,(s,0,0,-s,x,y0))); d.append(p.getCommands()); x+=hm[g][0]*s+track
    out=" ".join(d); out=re.sub(r'\d+\.\d+',lambda m:('%.1f'%float(m.group())).rstrip('0').rstrip('.'),out)
    return out,x-x0-track
INK="#111114";ACC="#ff5b2e";CRE="#f5f3ee"
def mark(x=0,y=0,ink=INK):
    return (f'<rect x="{x}" y="{y}" width="64" height="64" rx="18" fill="{ink}"/>'
            f'<path d="M{x+14} {y+16}h34v9H{x+35.5}v25h-9V{y+25}H{x+14}z" fill="{CRE}"/>'
            f'<circle cx="{x+47}" cy="{y+45}" r="7" fill="{ACC}"/>')
BG=G+"Bricolage Grotesque/BricolageGrotesque-VariableFont_opsz,wdth,wght.ttf"
w,ww=tp(BG,{"opsz":48,"wdth":100,"wght":780},"Takemi",34,78,44)
s,sw=tp(BG,{"opsz":48,"wdth":100,"wght":500},"Studio",34,78+ww+9,44)
W=int(78+ww+9+sw+3)
def logo(color,sub):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} 64" role="img" aria-label="Takemi Studio"><title>Takemi Studio</title>{mark()}<path d="{w}" fill="{color}"/><path d="{s}" fill="{sub}"/></svg>\n'
open("assets/takemi-logo.svg","w").write(logo(INK,"#6b6a74"))
open("assets/takemi-logo-light.svg","w").write(logo(CRE,"#a19faa"))
open("_src/partials/takemi_logo.svg","w").write(f'<svg class="tlogo" viewBox="0 0 {W} 64" width="{W}" height="64" aria-hidden="true" focusable="false">{mark().replace('<rect ','<rect class="m" ',1)}<path d="{w}" fill="currentColor"/><path d="{s}" fill="currentColor" opacity=".58"/></svg>')
open("assets/takemi-mark.svg","w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{mark()}</svg>\n')
print(W)
