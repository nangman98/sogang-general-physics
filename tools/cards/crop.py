# tools/cards/shoot.mjs가 /tmp/thumbraw에 찍은 그림을 정사각형으로 잘라 assets/cards에 webp로 둔다.
# 내용의 가운데를 기준으로 짧은 변 길이의 정사각형을 자른다. 시뮬레이션이 없거나 처음 화면이 빈 세 쪽은 잘지 않고 여백을 둔다.
from PIL import Image, ImageChops
import glob, os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets','cards')
for f in sorted(glob.glob('/tmp/thumbraw/*.png')):
    im=Image.open(f).convert('RGB'); w,h=im.size
    bg=Image.new('RGB',im.size,im.getpixel((2,2)))
    bb=ImageChops.difference(im,bg).convert('L').point(lambda v:255 if v>18 else 0).getbbox() or (0,0,w,h)
    cx=(bb[0]+bb[2])/2; cy=(bb[1]+bb[3])/2
    if os.path.basename(f)[:-4] in ('ch01-index','ch06-circular','ch24-potential-energy'):
        s=max(w,h); sq=Image.new('RGB',(s,s),im.getpixel((w-2,h-2))); sq.paste(im,((s-w)//2,(s-h)//2)); sq.resize((480,480),Image.LANCZOS).save(f'{OUT}/{os.path.basename(f)[:-4]}.webp',quality=80,method=6); continue
    s=min(w,h)
    x0=int(min(max(cx-s/2,0),w-s)); y0=int(min(max(cy-s/2,0),h-s))
    sq=im.crop((x0,y0,x0+s,y0+s)).resize((480,480),Image.LANCZOS)
    sq.save(f'{OUT}/{os.path.basename(f)[:-4]}.webp',quality=80,method=6)
