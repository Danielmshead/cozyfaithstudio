"""Builds web-sized previews for the Takemi lines from the product folders (never _retired/)."""
from PIL import Image
import glob
P='/workspace/products/'
OUT='assets/img/'
def pad_square(im):
    w,h=im.size
    if w==h: return im
    s=max(w,h); bg=im.getpixel((2,2))
    c=Image.new('RGB',(s,s),bg); c.paste(im,((s-w)//2,(s-h)//2)); return c
def save(im,name,w,jpg=False):
    r=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS) if im.width!=w else im
    r.save(f'{OUT}{name}-{w}.webp','WEBP',quality=82,method=6)
    if jpg: r.save(f'{OUT}{name}-{w}.jpg','JPEG',quality=80,optimize=True,progressive=True)
N=P+'nursery/'; S=P+'streamer/01_tiny_kaiju/previews/'; C=P+'celula_kids/previews/'
sets={
 'astro':[N+'01_astronaut/previews/0%d'%i for i in range(1,5)],
 'astro-pt':[N+'01_astronaut/pt-BR/previews/0%d'%i for i in range(1,5)],
 'pk':[N+'02_pixel_kaiju/previews/0%d'%i for i in range(1,5)],
 'pk-pt':[N+'02_pixel_kaiju/pt-BR/previews/0%d'%i for i in range(1,5)],
 'tk':[S+'00_cover_1200x800.png',S+'01_preview_sheet_dark_light.png',S+'02_mock_chat_actual_size.png',S+'03_mock_chat_2x_zoom.png'],
 'tk-pt':[S+'00_cover_1200x800_ptbr.png',S+'01_preview_sheet_dark_light_ptbr.png',S+'02_mock_chat_actual_size_ptbr.png',S+'03_mock_chat_2x_zoom_ptbr.png'],
 'rt':[C+'cover_en.png',C+'sample_spread_en.png',C+'whats_inside_en.png'],
 'rt-pt':[C+'cover_pt-BR.png',C+'sample_spread_pt-BR.png',C+'whats_inside_pt-BR.png'],
}
# CozyFaith factory products (Payhip listings + finished, unlisted ones); previews are already watermarked
F='/workspace/factory/work/'
for k,d in {'abide':'kjv_prayer_journal-v1','memo':'kjv_memory_cards-v1','hymn':'pd_hymn_prints-v1','risen':'easter_he_is_risen_art-v1'}.items():
    sets[k]=sorted(glob.glob(F+d+'/previews/0[1-3]_*.jpg'))

# The nursery "personalized example" previews must not show a real child's name: re-render them with a neutral placeholder.
import os, subprocess, sys
CACHE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'.cache'); os.makedirs(CACHE,exist_ok=True)
GEN='''import sys
d,key,name,msg,out=sys.argv[1:6]
sys.path.insert(0,'/workspace/products/nursery/%s/_build'%d)
import compose as C
im,*_=C.compose(key,name,msg,2400,3000); im.convert('RGB').save(out,quality=92)
'''
NEUTRAL={'astro':('en','01_astronaut','05_helmet','Your Name','OUR LITTLE ASTRONAUT'),
         'astro-pt':('pt','01_astronaut','05_helmet','Seu Nome','NOSSO PEQUENO ASTRONAUTA'),
         'pk':('en','02_pixel_kaiju','05_crown','YOUR NAME','our little gamer'),
         'pk-pt':('pt','02_pixel_kaiju','05_crown','SEU NOME','nosso pequeno gamer')}
for k,(ed,d,key,name,msg) in NEUTRAL.items():
    out=f'{CACHE}/{k}-neutral.jpg'
    if not os.path.exists(out):
        subprocess.run([sys.executable,'-c',GEN,d,key,name,msg,out],check=True,env={**os.environ,'ED':ed})
    sets[k][3]=out

only=set(sys.argv[1:])
for k,fs in sets.items():
    if only and k not in only and not any(o.startswith(k+'-') for o in only): continue
    for i,f in enumerate(fs,1):
        if only and k not in only and f'{k}-{i}' not in only: continue
        if not f.endswith(('.png','.jpg')): f=glob.glob(f+'_*')[0]
        assert '_retired' not in f
        im=Image.open(f).convert('RGB'); pixel = k.startswith('tk')
        sq=pad_square(im)
        name=f'{k}-{i}'
        if i==1:
            for w in (480,960):
                r=sq.resize((w,w),Image.NEAREST if pixel and sq.width%w==0 else Image.LANCZOS)
                r.save(f'{OUT}{name}-{w}.webp','WEBP',quality=84,method=6)
                if w==960: r.save(f'{OUT}{name}-{w}.jpg','JPEG',quality=82,optimize=True,progressive=True)
        t=sq.resize((240,240),Image.LANCZOS); t.save(f'{OUT}{name}-240.webp','WEBP',quality=80,method=6)
        big=im.copy(); big.thumbnail((1440,1440),Image.LANCZOS); big.save(f'{OUT}{name}-1440.webp','WEBP',quality=84,method=6)
        print(name,f.split('/workspace/')[-1],im.size)

# extra 960 size for the nursery room mockup used on the Kids line card
for k in ('astro-2', 'astro-pt-2') if not only else ():
    im = Image.open('assets/img/%s-1440.webp' % k); im.thumbnail((960, 960), Image.LANCZOS)
    im.save('assets/img/%s-960.webp' % k, quality=82, method=6)
