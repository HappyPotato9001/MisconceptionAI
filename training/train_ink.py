"""Rebuild the small offline symbol model with no student data or network calls.

Run from the repo root after npm ci and pip install -r training/requirements.txt.
Only the resulting float weights are needed by the browser.
"""
from io import BytesIO
from pathlib import Path
import math
import random
import time

import numpy as np
import torch
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from torch import nn

# Each pen path is a sequence of x,y control points in a 10 by 10 space.
# Spaces separate points. A slash lifts the pen. Variants use different pen orders.
PENS = {
    '0': ['40 21 13 07 19 39 59 78 86 83 72 61 40', '50 31 22 14 17 29 49 68 77 84 81 60 50'],
    '1': ['40 49', '13 40 49', '12 40 49/19 79', '11 30 39 69', '31 40 49'],
    '2': ['02 20 50 71 72 64 46 09 79', '03 11 30 50 71 73 56 38 09 49 89',
          '02 10 40 61 63 45 17 09 29 47 69 79', '02 20 50 72 64 19 79'],
    '3': ['01 30 70 44 65 76 78 59 29 08', '01 20 50 71 72 54 24 54 75 77 59 29 08',
          '02 10 50 62 54 24 45 65 77 69 19 08'],
    '4': ['60 06 86/60 69', '20 05 06 86/51 59', '10 06 86/60 69', '40 07 87/61 69'],
    '5': ['70 10 04 23 53 75 77 59 29 08', '70 10 14 44 65 76 78 59 19 07',
          '10 04 34 65 77 58 39 09/10 80'],
    '6': ['60 30 12 05 08 29 59 78 76 54 24 06', '50 21 04 07 19 49 78 75 63 33 14 05'],
    '7': ['00 80 29', '02 00 80 47 39/25 75', '00 70 29/25 75', '01 20 80 54 39'],
    '8': ['24 02 11 30 60 71 73 54 26 08 19 59 78 76 54 24',
          '34 13 11 30 60 72 64 25 07 18 39 69 78 76 54 34'],
    '9': ['73 51 30 11 03 15 45 63 71 79', '71 50 20 01 03 15 45 63 71 77 59 29',
          '60 30 11 03 15 45 62 60 69'],
    '+': ['04 84/40 49', '05 85/41 49'],
    '-': ['04 94'],
    'x': ['00 79/70 09', '00 79/80 09', '01 20 36 59 79/70 51 28 09'],
    '=': ['02 92/06 96', '01 91/07 97'],
    '(': ['50 22 14 16 27 49', '40 21 13 16 28 49', '40 04 05 49'],
    ')': ['10 32 44 46 37 19', '00 21 33 36 28 09', '00 44 45 09'],
    '/': ['09 70', '09 60', '09 90'],
    '*': ['04 84/10 79/70 19', '01 89/81 09/40 49', '04 94/50 59/01 89/81 09']
}
LABELS = ''.join(PENS)
SEED = 7182
rng = random.Random(SEED)
torch.manual_seed(SEED)
torch.set_num_threads(3)
torch.use_deterministic_algorithms(True)


def fonts():
    for f in ['@fontsource/caveat/files/caveat-latin-600-normal.woff2',
              '@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2']:
        font = TTFont('node_modules/' + f)
        stream = BytesIO()
        font.flavor = None
        font.save(stream)
        stream.seek(0)
        yield ImageFont.truetype(stream, size=72)


FONTS = list(fonts())


def sample(label):
    im = Image.new('L', (140, 140))
    draw = ImageDraw.Draw(im)
    if rng.random() < 0.26:
        draw.text((70, 70), label, fill=255, font=rng.choice(FONTS), anchor='mm',
                  stroke_width=rng.choice([0, 0, 1, 2]))
    else:
        scale = rng.uniform(5, 9)
        width = round(rng.uniform(.48, 1.65) * scale)
        noise = rng.uniform(.05, .55) * scale
        path = rng.choice(PENS[label])
        for stroke in path.split('/'):
            pts = [(round(70 + (int(x)-4.5)*scale + rng.uniform(-noise, noise)),
                    round(70 + (int(y)-4.5)*scale + rng.uniform(-noise, noise)))
                   for x, y in stroke.split()]
            if pts[0] == pts[-1] or stroke[:2] == stroke[-2:]:
                pts[-1] = pts[0]
            draw.line(pts, width=width, fill=255, joint='curve')
            for x, y in pts:
                r = width / 2
                draw.ellipse((x-r, y-r, x+r, y+r), fill=255)
    theta = math.radians(rng.uniform(-10, 10))
    a, b = rng.uniform(.8, 1.22), rng.uniform(-.2, .17) - math.sin(theta)
    c, d = math.sin(theta), rng.uniform(.84, 1.2)
    im = im.transform(im.size, Image.Transform.AFFINE,
                      (a, b, 70*(1-a-b), c, d, 70*(1-c-d)))
    im = im.crop(im.getbbox())
    # Mirror the browser's centered, aspect-preserving 20 x 20 thumbnail.
    scale = 16 / max(im.size)
    norm = Image.new('L', (20, 20))
    w, h = [max(1, round(n * scale)) for n in im.size]
    resized = im.resize((w, h), Image.Resampling.BOX)
    norm.paste(resized, ((20-w)//2, (20-h)//2))
    if rng.random() < 0.33:
        norm = norm.filter(ImageFilter.GaussianBlur(.42))
    return np.asarray(norm, dtype=np.float32) / 255


def dataset(per_label):
    x = np.stack([sample(ch) for ch in LABELS for _ in range(per_label)])
    y = torch.arange(len(LABELS)).repeat_interleave(per_label)
    return torch.from_numpy(x)[:, None], y


def main():
    started = time.time()
    x, y = dataset(1200)
    test_x, test_y = dataset(100)
    model = nn.Sequential(
        nn.Conv2d(1, 10, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
        nn.Conv2d(10, 18, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
        nn.Flatten(), nn.Dropout(.15), nn.Linear(18 * 5 * 5, len(LABELS)),
    )
    print('labels', LABELS, 'training', len(y), 'synthetic check',len(test_y), flush=True)
    optimizer = torch.optim.AdamW(model.parameters(), lr=.004)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=14)
    for epoch in range(14):
        model.train()
        for indices in torch.randperm(len(y)).split(128):
            optimizer.zero_grad()
            losses = nn.functional.cross_entropy(model(x[indices]), y[indices])
            losses.backward()
            optimizer.step()
        scheduler.step()
        model.eval()
        with torch.no_grad():
            predicted = model(test_x).argmax(dim=1)
            print(epoch + 1, 'synthetic matches', int((predicted == test_y).sum()),
                  'seconds', round(time.time() - started, 2), flush=True)
    weights = np.concatenate([p.detach().numpy().ravel() for p in model.parameters()])
    Path('public/ink-v1.bin').write_bytes(weights.astype('<f4').tobytes())


if __name__ == '__main__':
    main()
