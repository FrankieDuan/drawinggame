"""Small original pixel puppets: vision supplies the silhouette, palette and acting."""
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageOps
import colorsys
import re

from finish import png

direction = """
Choose a rendering route. For simple sketches of a head on lines/stick people, or a personified basic shape/face with very few details, ALWAYS use "puppet" instead of writing drawing commands. Preserve the actual head shape, eye expressions, mood, ears, posture, original colors. A crooked line smile or a stroke inside a face is NOT a skull, scar, whisker or injury. Do NOT invent grim, bone or undead themes. Complete a cute, confident original arcade mascot. For these return art:[], extras:[], layout:"", and a "puppet" object:
{"shape":"round","eyes":"wink","mouth":"grin","gesture":"wave","ear":"none","gear":"goggles","costume":"runner","face":"#ffc247","cloth":"#087daa","accent":"#ff6140"}.
Choose shape: round (circle), wide (flatter), square (box), drop, star, cloud, triangle, bean (tall). eyes: bright, wink, happy, sleepy, fierce, dots. mouth: smile, grin, tiny, cat, flat, surprised, frown. gesture: wave, guard, dash, cheer. ear: none, cat, bear, bunny. gear: none, crown, sprout, goggles, antenna, bow, wizard, headband, bolt. costume: runner (striped trainers, long scarf), knight (gold trim, cape), pilot (flight suit, headphones), mage (star cloak), bot (armored robot). face, cloth, accent are 6-digit hex colors. Choose contrasting lively colors, a light face for uncolored doodles, and one iconic accent inspired by the powers. Pick gear based on the picture and description. Respect bare head, simple face, etc if requested. Describe only the selected parts in look. Do not copy example choices. Keep seen literal. For complex creatures, non-humanoid subjects or custom additions this rig cannot depict, omit puppet and use the detailed art instructions above.
"""

INK = '#211936'
CREAM = '#fff7c7'
WHITE = '#fffefa'
PINK = '#ff786f'
GOLD = '#ffbe31'
SAND = '#ca692b'


def ramp(code, default):
    if not isinstance(code, str) or not re.fullmatch('#?[a-fA-F0-9]{6}', code):
        code = default
    h, s, v = colorsys.rgb_to_hsv(*(x/255 for x in bytes.fromhex(code.strip('#'))))
    def hue(turn, saturation, value):
        return tuple(round(c*255) for c in colorsys.hsv_to_rgb(
            (h+turn)%1, min(1, saturation), min(1, value)))
    shift = .042 if .16 < h < .72 else -.038
    return (hue(shift, s*.9+.08, v*.61+.03), hue(shift*.55, s, v*.82),
            hue(0, s, v), hue(-shift*.5, s*.64, v*.73+.34))


class Painter:
    def __init__(self):
        self.im = Image.new('RGBA', (100, 108))
        self.d = ImageDraw.Draw(self.im)

    def oval(self, x, y, rx, ry, color):
        self.d.ellipse((x-rx,y-ry,x+rx,y+ry), color)

    def rect(self, x, y, w, h, color):
        self.d.rectangle((x,y,x+w-1,y+h-1),color)

    def poly(self, points, color):
        self.d.polygon(points,color)

    def line(self, points, color, w=2):
        self.d.line(points,color,w,joint='curve')

    def piece(self, palette, points, depth=3, border=1, radius=None):
        mask = Image.new('L', self.im.size)
        d = ImageDraw.Draw(mask)
        if radius is None:
            d.polygon(points,255)
        else:
            d.rounded_rectangle(points,radius,255)
        if border:
            self.im.paste(INK,mask=mask.filter(ImageFilter.MaxFilter(1+border*2)))
        self.im.paste(palette[2],mask=mask)
        for dx,dy,color in ((-depth,-depth-1,palette[1]),(-1,-2,palette[0]),(1,1,palette[3])):
            offset = Image.new('L',mask.size)
            offset.paste(mask,(dx,dy))
            self.im.paste(color,mask=ImageChops.subtract(mask,offset))

    def shine(self,x,y):
        self.rect(x-3,y-1,7,2,CREAM)
        self.rect(x-1,y-3,2,7,WHITE)

    def gem(self,x,y,r=5):
        self.poly([x-r,y,x,y-r,x+r,y,x,y+r],INK)
        self.poly([x-r+1,y,x,y-r+1,x+r-1,y,x,y+r-1],GOLD)
        self.poly([x-r+1,y,x,y-r+1,x,y+1],CREAM)

    def export(self,left):
        outline = Image.new('RGBA',self.im.size,INK)
        outline.putalpha(self.im.getchannel('A').filter(ImageFilter.MaxFilter(3)))
        outline.alpha_composite(self.im)
        im = outline.crop(outline.getbbox())
        return png(ImageOps.mirror(im) if left else im)


def puppet(spec,left=False):
    p = Painter()
    oval,rect,poly,line,piece = p.oval,p.rect,p.poly,p.line,p.piece
    suit,pose = spec.get('costume'),spec.get('gesture')
    gear,ear = spec.get('gear'),spec.get('ear')
    shape = spec.get('shape')
    face = ramp(spec.get('face'),'#ffcf53')
    cloth = ramp(spec.get('cloth'),'#336bcd')
    accent = ramp(spec.get('accent'),'#ff4833')
    shoe = ramp('#3d3768','#3d3768')
    metal = ramp('#bbcee8','#bbcee8')
    gold = ramp(GOLD,GOLD)
    # Feet, the coat tails and the trailing strip are behind the torso.
    if suit in ('knight','mage'):
        piece(accent,[33,57,58,57,74,88,54,86,43,92,18,91,23,84,7,87,18,76])
        poly([33,64,15,83,29,77,25,87,40,78],accent[1])
        line([17,83,26,79,23,88,39,84],GOLD)
        p.shine(31,79)
    elif suit!='bot':
        piece(accent,[40,61,26,54,14,54,5,60,13,62,6,68,22,64,34,71])
        line([10,59,19,57,25,58],accent[3])
        poly([13,65,22,60,32,64,22,62],accent[0])
    for i, (x,y) in enumerate(((28,90),(57,90))):
        if pose=='dash' and not i:x,y=18,82
        if pose=='cheer' and i:x,y=66,84
        line([42+i*9,77,x+4,y],INK,14)
        line([42+i*9,77,x+4,y],shoe[2],9)
        piece(metal if suit=='bot' else cloth,(x-3,y-6,x+10,y+5),radius=3)
        piece(shoe,[x-4,y,x+11,y,x+16,y+3,x+17,y+7,x-4,y+7])
        rect(x-3,y+5,19,2,CREAM)
        rect(x-1,y-3,10,3,accent[2])
        rect(x+11,y+2,4,2,metal[2])
    piece(cloth,[34,59,61,58,67,77,61,84,36,84,29,77],5)
    if suit=='bot':
        piece(metal,(34,63,61,80),radius=4)
        rect(39,69,18,8,INK)
        for i in range(3):rect(41+5*i,71,4,4,accent[3])
    else:
        poly([35,66,46,72,59,67,55,78,42,80],cloth[1])
        line([51,68,49,79],INK)
        line([52,68,50,79],cloth[3])
        rect(33,78,30,4,INK)
        rect(44,78,10,4,GOLD)
        rect(47,79,5,2,SAND)
        if suit in ('mage','knight'):line([35,73,44,77,54,77,63,73],GOLD)
    # Large head, clean eye zone. The visible contour changes before features are laid in.
    if ear in ('cat','bunny','bear'):
        for x,t in ((31,-1),(66,1)):
            if ear=='cat':
                piece(face,[x-11,35,x+t*7,9,x+12,31])
                poly([x-6,31,x+t*6,16,x+7,30],PINK)
            else:
                top=3 if ear=='bunny' else 14
                piece(face,(x-8,top,x+8,37),radius=8)
                oval(x,top+10,4,7,PINK)
    if shape=='star':
        piece(face,[49,11,61,28,84,32,68,48,71,69,48,59,26,68,29,47,12,32,37,28],5)
    elif shape=='triangle':
        piece(face,[44,15,53,15,78,55,74,62,26,62,21,56],5)
    elif shape=='cloud':
        piece(face,[18,46,21,37,28,34,30,26,37,23,42,23,48,18,57,18,64,22,68,30,76,33,80,42,77,51,72,53,69,59,61,62,34,62,28,57,22,55],5)
    elif shape=='drop':
        piece(face,[25,42,32,31,42,24,49,20,57,10,58,24,70,34,74,45,72,53,66,59,55,63,39,62,29,56],5)
    else:
        bbox,radius={'wide':((18,24,78,61),18),'square':((24,20,73,62),8),
                     'bean':((28,13,69,62),20)}.get(shape,((23,18,73,62),22))
        piece(face,bbox,6,radius=radius)
    if suit=='pilot':
        piece(shoe,(20,34,32,51),radius=5)
        piece(accent,(21,36,29,48),radius=3)
        rect(22,38,2,6,accent[3])
    if shape in ('round','wide','square','bean'):
        line([32,32,34,29,38,28],face[3],3)
        rect(39,27,3,2,CREAM)
    # Eyes never intersect headgear or the mouth, even on narrow shapes.
    eye = spec.get('eyes')
    dark = sum(face[2]) < 290
    pen = CREAM if dark else INK
    for i,t in enumerate((-1,1)):
        x,y=51+t*(8 if shape=='triangle' else 10),43
        if eye=='happy' or (eye=='wink' and not i):
            line([x-4,y+1,x-2,y-2,x+1,y-2,x+4,y+1],pen,3)
        elif eye=='sleepy':
            line([x-4,y-1,x+4,y-1],pen,2)
            rect(x,y,3,3,pen)
        elif eye=='dots':
            oval(x,y,2,3,pen)
        else:
            oval(x,y,4,6,WHITE if dark else face[1])
            oval(x,y,3,5,INK)
            rect(x-2,y-4,5,8,INK)
            rect(x-2,y-4,3,3,WHITE)
            rect(x,y+2,2,2,(111,102,204))
            if eye=='fierce':
                line([x-4*t,y-3,x+4*t,y-7],pen,3)
        rect(x+4*t-2,50,5,2,PINK)
    mouth=spec.get('mouth')
    if mouth=='grin':
        poly([45,50,57,50,55,55,52,57,49,57,46,54],INK)
        rect(47,51,8,2,WHITE)
        rect(49,55,4,2,PINK)
    elif mouth=='cat':line([46,51,48,53,51,51,54,53,56,51],pen)
    elif mouth=='surprised':oval(51,53,2,3,pen)
    elif mouth=='tiny':rect(50,52,3,2,pen)
    elif mouth=='flat':rect(47,52,8,2,pen)
    elif mouth=='frown':line([47,54,50,51,53,51,55,53],pen)
    else:line([46,51,48,54,53,54,56,51],pen)
    # Headwear stays clear of both eyes.
    if gear=='crown':
        piece(gold,[32,12,41,19,49,8,57,19,66,12,63,28,35,28])
        rect(36,24,26,2,CREAM)
        oval(49,21,4,4,INK)
        oval(49,21,3,3,accent[2])
        rect(47,19,2,2,WHITE)
    elif gear=='wizard':
        piece(cloth,[24,27,36,17,43,7,53,3,67,9,56,13,63,23,76,28,65,32,27,32,17,29])
        poly([31,22,60,18,63,23,28,26],accent[2])
        line([24,28,38,27,65,27],cloth[3])
        p.gem(43,21)
        p.shine(59,8)
    elif gear=='antenna':
        line([48,22,45,10],INK,5)
        line([48,22,45,10],metal[2])
        piece(accent,(40,3,51,13),radius=5)
        rect(43,5,4,3,WHITE)
    elif gear=='sprout':
        line([48,25,47,12],INK,5)
        line([48,25,47,12],'#68d342')
        leaf=ramp('#69e648','#69e648')
        piece(leaf,[47,17,37,16,30,8,41,8,47,12])
        piece(leaf,[47,14,54,6,65,4,62,11,55,15,48,16])
    elif gear=='headband':
        piece(accent,[36,30,19,16,8,18,24,27,12,32,27,32])
        piece(accent,[26,28,61,24,71,26,72,32,34,34,25,33])
        p.gem(43,30)
    elif gear=='goggles':
        piece(shoe,(26,21,73,28),radius=3)
        for x in (40,60):
            piece(gold,(x-9,16,x+8,31),radius=6)
            piece(shoe,(x-6,19,x+5,28),radius=3)
            line([x-4,25,x,20],'#8de9ff',3)
            rect(x+2,21,2,2,WHITE)
    elif gear=='bow':
        piece(accent,[31,21,19,13,17,22,20,30,30,26,43,32,45,17])
        piece(accent,(26,19,35,27),radius=4)
        rect(28,21,4,2,WHITE)
    elif gear=='bolt':
        piece(gold,[24,17,37,12,31,22,40,20,23,35,26,26,19,28])
    if suit!='bot':
        piece(accent,[31,57,46,61,65,58,64,65,49,70,32,65],3)
        line([35,60,48,64,62,61],accent[3])
        if suit in ('knight','mage'):p.gem(50,66)
        else:piece(accent,(30,58,40,67),radius=4)
    # Foreshortened sleeves and contrasting gloves.
    hands={'dash':((16,73),(80,61)), 'wave':((26,75),(84,43)),
           'cheer':((12,46),(86,47))}.get(pose,((28,70),(73,61)))
    for i,(x,y) in enumerate(hands):
        elbow=(23 if not i else 72,72 if not i else 70)
        path=[35+i*25,68,*elbow,x,y]
        line(path,INK,13)
        line(path,cloth[2],9)
        line(path,cloth[3],2)
        glove = metal if suit in ('knight','bot') else accent
        piece(glove,(x-8,y-8,x+8,y+7),radius=5)
        rect(x-5,y-6,7,2,glove[3])
        if i and pose=='wave':
            for j in range(3):
                piece(glove,(x-8+j*6,y-13-(j%2)*3,x-4+j*6,y-5),radius=2)
            rect(x-6,y-6,12,4,glove[2])
        piece(glove,(x-10,y-2,x-5,y+4),radius=2)
        rect(x-6,y+5,13,2,CREAM if suit!='knight' else GOLD)
    return p.export(left)
