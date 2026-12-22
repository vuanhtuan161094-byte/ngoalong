#!/usr/bin/env python3
"""Read-only Ngoalong raster review; optional explicit new comparison PNG. Pillow required."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageStat


def load(p):
    with Image.open(p) as im:
        if im.width * im.height > 30000000:
            raise ValueError('image too large')
        return im.convert('RGBA')


def compare(before, after, output=None):
    a, b = load(before), load(after)
    if a.size != b.size:
        raise ValueError('recapture identical viewport')
    def flatten(im):
        return Image.alpha_composite(Image.new('RGBA', im.size, '#222222'), im).convert('RGB')
    a, b = flatten(a), flatten(b)
    d = ImageChops.difference(a, b)
    mask = d.convert('L').point(lambda x: 255 if x > 12 else 0)
    result = {'size': list(a.size), 'changed_luma_gt12_fraction': mask.histogram()[255] / (a.width*a.height), 'mean_abs_rgb': ImageStat.Stat(d).mean, 'note': 'Pixel difference is not art quality; match save, camera and phase.'}
    if output:
        panel = Image.new('RGB', (a.width*2, a.height*2+48), '#222222')
        panel.paste(a, (0,24)); panel.paste(b, (a.width,24)); panel.paste(d, (0,a.height+48))
        draw = ImageDraw.Draw(panel)
        draw.text((8,5), 'BEFORE', fill='white'); draw.text((a.width+8,5), 'AFTER', fill='white'); draw.text((8,a.height+29), 'RGB DIFFERENCE', fill='white')
        with Path(output).open('xb') as f:
            panel.save(f, format='PNG')
        result['sheet'] = str(output)
    return result


def atlas(file, width, height):
    im = load(file)
    if width <= 0 or height <= 0 or im.width % width or im.height % height:
        raise ValueError('atlas dimensions not divisible by cell')
    rows = []
    for y in range(0,im.height,height):
        for x in range(0,im.width,width):
            cel = im.crop((x,y,x+width,y+height))
            alpha = cel.getchannel('A')
            bounds = alpha.getbbox()
            rows.append({'cell': len(rows), 'alpha_bounds': bounds, 'hash': hashlib.sha256(cel.tobytes()).hexdigest(), 'touches_edge': bool(bounds and (bounds[0]==0 or bounds[1]==0 or bounds[2]==width or bounds[3]==height))})
    return {'size': list(im.size), 'cells': len(rows), 'nonempty': sum(r['alpha_bounds'] is not None for r in rows), 'distinct_nonempty': len({r['hash'] for r in rows if r['alpha_bounds']}), 'rows': rows, 'note': 'Grid atlas only; technical indicators, not proof of authored motion or visual approval.'}


def selftest():
    from tempfile import TemporaryDirectory
    with TemporaryDirectory() as folder:
        p = Path(folder)
        im = Image.new('RGBA',(16,8)); im.putpixel((2,2),(255,0,0,255)); im.putpixel((10,3),(0,255,0,255)); im.save(p/'a.png')
        a = atlas(p/'a.png',8,8)
        assert a['nonempty']==2 and a['distinct_nonempty']==2
        assert compare(p/'a.png',p/'a.png')['changed_luma_gt12_fraction']==0
        im.putpixel((3,3),(255,255,255,255)); im.save(p/'b.png')
        assert compare(p/'a.png',p/'b.png',p/'review.png')['changed_luma_gt12_fraction']>0
        try:
            compare(p/'a.png',p/'b.png',p/'review.png')
        except FileExistsError:
            pass
        else:
            raise AssertionError('overwrite not rejected')
    return {'selftest':'PASS synthetic atlas and compare checks'}


def main():
    p=argparse.ArgumentParser(description=__doc__); sub=p.add_subparsers(dest='cmd',required=True)
    q=sub.add_parser('compare'); q.add_argument('before'); q.add_argument('after'); q.add_argument('--output')
    q=sub.add_parser('atlas'); q.add_argument('file'); q.add_argument('--width',type=int,default=96); q.add_argument('--height',type=int,default=112)
    sub.add_parser('selftest'); a=p.parse_args()
    result=selftest() if a.cmd=='selftest' else compare(a.before,a.after,a.output) if a.cmd=='compare' else atlas(a.file,a.width,a.height)
    print(json.dumps(result,ensure_ascii=False,indent=2))


if __name__=='__main__':
    main()
