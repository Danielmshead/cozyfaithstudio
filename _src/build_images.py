"""Builds web-sized previews for the Takemi lines from the product folders (never _retired/)."""
from PIL import Image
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
import glob
for k,fs in sets.items():
    for i,f in enumerate(fs,1):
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
        print(name,f.split('/products/')[1],im.size)

# extra 960 size for the nursery room mockup used on the Kids line card
for k in ('astro-2', 'astro-pt-2'):
    im = Image.open('assets/img/%s-1440.webp' % k); im.thumbnail((960, 960), Image.LANCZOS)
    im.save('assets/img/%s-960.webp' % k, quality=82, method=6)
