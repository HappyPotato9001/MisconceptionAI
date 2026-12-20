"""Render facsimiles for the upload demo and local development. No real handwriting."""
from pathlib import Path
import json
import sys

from PIL import Image, ImageDraw
from train_ink import rng, FONTS

# Mask rendering uses the same synthetic stroke family as training. These
# fixtures exercise layout & integration, not independent OCR accuracy.
from train_ink import PENS

def hand(ch):
    im = Image.new("L", (100, 100))
    d = ImageDraw.Draw(im)
    stroke_width = rng.randint(5, 8)
    for stroke in rng.choice(PENS[ch]).split('/'):
        parts = [(12+int(x)*8+rng.uniform(-1.9,1.9), 11+int(y)*8+rng.uniform(-1.9,1.9))
                 for x,y in stroke.split()]
        d.line(parts, width=stroke_width, fill=255, joint='curve')
        for x,y in parts:
            d.ellipse((x-stroke_width/2, y-stroke_width/2,x+stroke_width/2,y+stroke_width/2), fill=255)
    im = im.rotate(rng.randint(-4,4))
    return im.crop(im.getbbox())


def draw(lines, font=None):
    canvas=Image.new("RGB",(1040,60+130*len(lines)),(255,254,249))
    for i,line in enumerate(lines):
        x=72
        for c in line:
            if font is None:
                glyph=hand(c)
            else:
                glyph=Image.new("L",(120,120))
                ImageDraw.Draw(glyph).text((60,60),c,font=FONTS[font],anchor='mm',fill=255)
                glyph=glyph.crop(glyph.getbbox())
            top=95+130*i-glyph.height//2+rng.randint(-4,4)
            canvas.paste((30,53,100),(x,top,x+glyph.width,top+glyph.height),glyph)
            x+=glyph.width+rng.randint(14,21)
    return canvas

if __name__=='__main__':
    rng.seed(3701)
    path=Path(sys.argv[1])
    path.mkdir(exist_ok=True,parents=True)
    groups = [['2(x+3)=14','2x+3=14','2x=11'],['1/2+1/3','2/5'],['7-(-4)+2','7-4+2','3+2'],
              ['3+2*5','5*5'],['2x+6=14','2x=8','x=3'],['12+9','12+8+1','19'],
              ['4(x-5)=8','4x-5=8'],['40-18','40-10-8']]
    for j, font in enumerate([None,0,1]):
        for i,lines in enumerate(groups):
            canvas=draw(lines,font)
            if i<3 and j==0: canvas.save(f'public/ink-{i}.png')
            (path/f"{j}-{i}.rgba").write_bytes(canvas.convert('RGBA').tobytes())
            (path/f"{j}-{i}.json").write_text(json.dumps({'width':canvas.width, 'height':canvas.height, 'lines':lines}))
