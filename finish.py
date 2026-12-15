"""Ink-aware sprite finishing. All coordinates refer to the tight bounds of the sketch."""
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import cv2
import io,base64,math,re
cv2.setNumThreads(1)
INK='#29203e'
def png(im):
    buf=io.BytesIO()
    im.save(buf,format='PNG',optimize=True)
    return 'data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()

def rgb(value,default='#9361fc'):
    return value if isinstance(value,str) and re.fullmatch('#[0-9a-fA-F]{6}',value) else default

def clean_mask(a,minimum=6):
    n,labels,stats,_=cv2.connectedComponentsWithStats(a.astype('uint8'),8)
    keep=stats[:,4]>=minimum
    keep[0]=False
    return keep[labels]

def shift(a,dx,dy):
    result=np.roll(a,(dy,dx),(0,1))
    if dx>0:result[:,:dx]=0
    if dx<0:result[:,dx:]=0
    if dy>0:result[:dy,:]=0
    if dy<0:result[dy:,:]=0
    return result

def finish(sketch,style):
    img=Image.open(io.BytesIO(base64.b64decode(sketch.split(',')[1])))
    if img.size!=(512,512):raise ValueError('size')
    a=np.array(img.convert('RGB'))
    # Only remove near-paper regions connected to the frame, keeping white eyes.
    paper=((a.min(2)>213)&(np.ptp(a,axis=2)<38)).astype('uint8')
    paper=cv2.morphologyEx(paper,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    cv2.floodFill(paper,None,(0,0),2)
    fg=clean_mask(paper!=2,28)
    y,x=np.where(fg)
    if len(x)<60:return
    y0,y1,x0,x1=y.min(),y.max()+1,x.min(),x.max()+1
    fg=fg[y0:y1,x0:x1]
    a=a[y0:y1,x0:x1]
    # Median smooth paper grain; palette reduction keeps hand-drawn markings intact.
    a=cv2.medianBlur(a,5)
    h,w=fg.shape
    scale=96/max(h,w)
    dims=(max(2,round(w*scale)),max(2,round(h*scale)))
    coverage=cv2.resize(fg.astype('float32'),dims,interpolation=cv2.INTER_AREA)
    colors=cv2.resize(a.astype('float32')*fg[:,:,None],dims,interpolation=cv2.INTER_AREA)
    colors/=np.maximum(.001,coverage[:,:,None])
    orig=colors.clip(0,255).astype('uint8')
    fg=coverage>.45
    dark=a.max(2)<132
    ink=cv2.resize(dark.astype('float32'),dims,interpolation=cv2.INTER_AREA)>.39
    ink&=fg
    flat=Image.fromarray(orig).quantize(13,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB')
    paint=np.array(flat).astype(float)
    # Give enclosed areas of uncolored pencil sketches an AI-directed palette.
    n,labels,stats,centers=cv2.connectedComponentsWithStats((fg&~ink).astype('uint8'),4)
    palette=style.get('fills') or []
    if not isinstance(palette,list):palette=[]
    chromatic=(np.ptp(orig,axis=2)>55)&fg&~ink
    mono=chromatic.sum()<.09*fg.sum()
    ramps={}
    for section in sorted(range(1,n),key=lambda i:-stats[i,4]):
        m=labels==section
        if stats[section,4]<8:continue
        seed=np.median(orig[m],axis=0)
        if mono and min(seed)>155 and stats[section,4]>45:
            tone=rgb(palette[len(ramps)%len(palette)] if palette else '#ffc554')
            seed=np.array(tuple(bytes.fromhex(tone[1:])),float)
            ramps[section]=seed
        elif np.ptp(seed)<14 and min(seed)>200:
            seed=np.array([255.,251.,236.])
        else:
            seed=np.clip(seed+(seed-seed.mean())*.18,0,255)
            if np.mean(np.std(orig[m],axis=0))>38 and stats[section,4]>300:continue
        paint[m]=seed
        if stats[section,4]<35:continue
        # Hue-shifted shadow bands follow the real outline, independent of the model.
        shadow=m&~shift(m,-2,-4)
        deep=m&~shift(m,-1,-2)
        bright=m&~shift(m,1,2)&~shadow
        paint[shadow]=seed*[.84,.76,.86]+[12,0,12]
        paint[deep]=seed*[.66,.57,.75]+[22,6,25]
        paint[bright]=seed*.65+[96,91,70]
    # Thin interior ink and preserve larger pupils. Put one glint on the eye.
    paint[ink]=[45,33,62]
    n,ids,st,ct=cv2.connectedComponentsWithStats(ink.astype('uint8'),8)
    for i in range(1,n):
        px,py,pw,ph,area=st[i]
        if 4<=pw<=17 and 4<=ph<=19 and area>pw*ph*.5:
            paint[py+1:py+3,px+1:px+3]=[255,255,239]
    paint[~fg]=[38,28,60]
    body=padding(Image.fromarray(np.dstack((paint.clip(0,255).astype('uint8'),fg.astype('uint8')*255))))
    rim=Image.new('RGBA',body.size,INK)
    rim.putalpha(body.getchannel('A').filter(ImageFilter.MaxFilter(3)))
    rim.alpha_composite(body)
    return rim

def padding(a):
    out=Image.new('RGBA',(a.width+6,a.height+6))
    out.alpha_composite(a,(3,3))
    return out

def sticker(kind,c):
    # Reusable pixel components, not pre-baked characters.
    im=Image.new('RGBA',(64,64))
    d=ImageDraw.Draw(im)
    def poly(pts,tone):d.polygon(pts,tone)
    def box(x,y,w,h,tone):d.rectangle((x,y,x+w-1,y+h-1),tone)
    def dot(x,y,r,tone):d.ellipse((x-r,y-r,x+r,y+r),tone)
    def star(x,y,s):
        poly([(x+round(math.sin(j*math.pi/5)*s*(1 if j%2==0 else .5)),y-round(math.cos(j*math.pi/5)*s*(1 if j%2==0 else .5))) for j in range(10)],'#ffdb32')
        box(x-2,y-3,3,3,'#fffee4')
    color=np.array(tuple(bytes.fromhex(c[1:])),float)
    shadow=tuple((color*[.56,.48,.68]+[15,0,18]).astype(int))
    light=tuple((color*.68+[80,78,76]).astype(int))
    gold='#ffc22c';cream='#fff4b6'
    if kind=='wizard':
        poly([(10,48),(17,40),(24,22),(32,12),(44,7),(57,14),(45,17),(42,28),(49,43),(55,50)],shadow)
        poly([(13,45),(23,22),(33,11),(44,7),(55,13),(45,13),(36,25),(40,39)],c)
        poly([(20,32),(26,20),(35,11),(44,9),(34,15)],light)
        poly([(15,39),(45,36),(49,44),(12,47)],INK)
        poly([(12,42),(46,39),(47,42),(10,46)],gold)
        d.ellipse((3,43,60,56),shadow)
        d.ellipse((3,43,60,51),c)
        box(11,45,19,3,light)
        star(32,29,10)
        dot(55,15,3,gold)
    elif kind=='windmill':
        poly([(24,29),(37,29),(43,59),(19,59)],'#ba6650')
        poly([(24,28),(34,28),(34,59),(20,59)],'#ffdc92')
        box(26,49,8,11,INK);box(27,50,4,9,'#a54f3a')
        for i in range(4):
            def blade(points,tone):
                for _ in range(i):points=[(-y,x) for x,y in points]
                poly([(30+x,29+y) for x,y in points],tone)
            blade([(0,0),(-17,-26),(-26,-17),(-19,-7)],INK)
            blade([(0,0),(-16,-24),(-24,-17),(-18,-9)],c)
            blade([(-5,-5),(-16,-24),(-20,-20)],light)
            blade([(-16,-23),(-23,-17),(-21,-14),(-14,-20)],cream)
        dot(30,29,8,INK);dot(30,29,6,gold);dot(28,27,2,cream)
    elif kind=='crown':
        poly([(5,17),(19,31),(32,8),(45,31),(58,17),(51,53),(12,53)],shadow)
        poly([(6,18),(19,31),(32,8),(45,31),(57,18),(47,45),(12,45)],gold)
        box(12,42,40,4,cream)
        for x,y in [(6,16),(32,8),(57,16)]:dot(x,y,4,gold);dot(x-1,y-1,2,cream)
        poly([(32,22),(40,32),(32,41),(24,32)],INK);dot(32,32,5,c)
    elif kind=='bow':
        for x in (16,46):
            dot(x,32,13,shadow);dot(x,30,12,c);box(x-6,22,7,4,light)
        dot(31,33,9,INK);dot(31,33,7,c);dot(29,30,3,light)
    elif kind=='sprout':
        box(29,25,6,36,shadow)
        poly([(32,34),(8,29),(3,13),(21,14),(29,19)],c)
        poly([(30,35),(40,13),(59,4),(59,20),(51,30)],shadow)
        poly([(33,30),(40,12),(59,4),(49,19)],c)
        box(10,15,10,3,light)
    elif kind=='star':
        star(31,31,29)
    else:return
    bg=Image.new('RGBA',im.size,INK)
    bg.putalpha(im.getchannel('A').filter(ImageFilter.MaxFilter(5)))
    bg.alpha_composite(im)
    return bg.crop(bg.getbbox())

style_prompt="""
Give another key "style": {"fills":["#ffba39","#55dc88","#9954f3"],"facing":"left","gear":[["wizard","#9050ed",18],["windmill","#ed3a49",69]]}.
These are EXAMPLE VALUES ONLY. Fills: choose three harmonious lively colors matching this character for uncolored enclosed regions, largest first. facing: left, right or front according to where the drawn face looks.
gear: up to two large graphic embellishments ONLY IF EXPLICITLY REQUESTED in text and absent from source. Use [] when none. Valid types: wizard (wizard hat with star), windmill, crown, bow (ribbon), sprout, star. Format [type, vivid #hex color, horizontal center as percentage from 0 to 100 measured within TIGHT image bounds excluding blank paper]. Headgear goes above head, pinwheel on back, avoid covering eyes. Ignore this list for art/extras: the independent "art" must redraw the complete character with all requested gear.
"""

def polish(img,design,desc):
    style=design.get('style',{})
    if not isinstance(style,dict):style={}
    body=finish(img,style)
    if not body:return
    gear=style.get('gear',[])
    if not isinstance(gear,list):gear=[]
    orientation=style.get('facing')
    # Anchors come from the original drawing; hats and other items snap to its contour.
    items={}
    for item in gear[:2]:
        if not isinstance(item,list) or len(item)!=3:continue
        kind,c,x=item
        if kind not in ['wizard','windmill','crown','star','sprout','bow'] or not isinstance(x,(int,float)):continue
        items[kind]=(rgb(c),max(8,min(92,x)))
    if re.search(r'(巫师|魔法|法师|女巫)帽',desc) and not re.search('不要.*帽',desc):
        items.setdefault('wizard',('#9054f5',{'left':20,'right':80}.get(orientation,50)))
    if '风车' in desc and '不要' not in desc:items.setdefault('windmill',('#fe4532',30 if orientation=='right' else 70))
    parts=[]
    for kind,(color,x) in list(items.items())[:2]:
        item=sticker(kind,color)
        span={'wizard':.50,'windmill':.44,'star':.22,'bow':.37,'crown':.40,'sprout':.31}[kind]
        size=round(max(body.size)*span)
        item=item.resize((size,round(size*item.height/item.width)),Image.Resampling.NEAREST)
        cx=int(body.width*x/100)
        if parts and abs(cx-parts[0][0])<(size+parts[0][1].width)//2:
            cx=max(6,min(body.width-6,parts[0][0]+(1 if parts[0][0]<body.width/2 else -1)*((size+parts[0][1].width)//2+2)))
        col=np.array(body.getchannel('A'))[:,max(0,cx-3):cx+4]
        yy=np.where(col>0)[0]
        if not len(yy):continue
        y=int(yy.min())-item.height+max(4,round(size*.12))
        parts.append((cx,item,y))
    out=Image.new('RGBA',(body.width+128,body.height+128))
    out.alpha_composite(body,(64,64))
    for cx,item,y in parts:out.alpha_composite(item,(64+cx-item.width//2,64+y))
    return png(out.crop(out.getbbox()))
