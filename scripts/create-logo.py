"""Generate the standalone, outlined Tinkerberry logo (requires fonttools).

Run from any directory: python3 scripts/create-logo.py
Typeface licenses are in frontend/public/fonts. The output has no font dependencies.
"""
from pathlib import Path
from html import escape
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / 'frontend/public/fonts'

def lettering(text, font_file, size, tracking, x, baseline):
    font = TTFont(FONTS / font_file)
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    scale = size / font['head'].unitsPerEm
    pen = SVGPathPen(glyphs, ntos=lambda n: f'{n:.3f}'.rstrip('0').rstrip('.') if n else '0')
    cursor = x
    for character in text:
        name = cmap[ord(character)]
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, cursor, baseline)))
        cursor += font['hmtx'][name][0] * scale + tracking
    font.close()
    return pen.getCommands(), cursor - x - tracking

word, word_width = lettering('tinkerberry', 'font-9.ttf', 76, -3.2, 25, 89)
tagline = 'A LITTLE WORLD OF WONDER'
_, tagline_width = lettering(tagline, 'font-2.ttf', 10.2, 2.3, 0, 0)
tag, _ = lettering(tagline, 'font-2.ttf', 10.2, 2.3,
                    25 + (word_width - tagline_width) / 2, 117)
width = round(25 + word_width + 25)
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="144" viewBox="0 0 {width} 144" fill="none" role="img" aria-labelledby="logo-title logo-description">
  <title id="logo-title">Tinkerberry</title>
  <desc id="logo-description">Tinkerberry wordmark with the tagline A little world of wonder.</desc>
  <!-- Transparent background. Lettering is outlined for portable rendering.
       Source typefaces: Fraunces and DM Sans, SIL Open Font License. -->
  <path id="wordmark" fill="#203e31" d="{escape(word, quote=True)}"/>
  <path id="tagline" fill="#275c49" d="{escape(tag, quote=True)}"/>
</svg>
'''
output = ROOT / 'frontend/public/art/logo.svg'
output.write_text(svg)
print(f'Created {output.relative_to(ROOT)} ({width} × 144, transparent, outlined lettering)')
