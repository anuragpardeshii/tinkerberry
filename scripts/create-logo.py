"""Generate the standalone, outlined Tinkerberry logo (requires fonttools).

Run from any directory: python3 scripts/create-logo.py
Typeface licenses are in web/public/fonts. The output has no font dependencies.
"""
from pathlib import Path
from html import escape
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / 'web/public/fonts'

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

word, word_width = lettering('tinkerberry', 'font-9.ttf', 76, -3.2, 111, 89)
dot, dot_width = lettering('.', 'font-9.ttf', 76, 0, 111 + word_width - 1, 89)
lockup_width = word_width + dot_width - 1
tagline = 'A LITTLE WORLD OF WONDER'
_, tagline_width = lettering(tagline, 'font-2.ttf', 10.2, 2.3, 0, 0)
tag, _ = lettering(tagline, 'font-2.ttf', 10.2, 2.3,
                    111 + (lockup_width - tagline_width) / 2, 117)
width = round(111 + lockup_width + 25)
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="144" viewBox="0 0 {width} 144" fill="none" role="img" aria-labelledby="logo-title logo-description">
  <title id="logo-title">Tinkerberry</title>
  <desc id="logo-description">A green sun beside the Tinkerberry wordmark with a coral dot. A little world of wonder.</desc>
  <!-- Transparent background. Lettering is outlined for portable rendering.
       Source typefaces: Fraunces and DM Sans, SIL Open Font License. -->
  <g id="sun" transform="rotate(-12 57 70)" stroke="#2f7652" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="57" cy="70" r="13.5"/>
    <path d="M57 37v7 M57 96v7 M24 70h7 M83 70h7 M33.665 46.665l4.95 4.95 M75.385 88.385l4.95 4.95 M33.665 93.335l4.95-4.95 M75.385 51.615l4.95-4.95"/>
  </g>
  <path id="wordmark" fill="#203e31" d="{escape(word, quote=True)}"/>
  <path id="coral-dot" fill="#b33f24" d="{escape(dot, quote=True)}"/>
  <path id="tagline" fill="#275c49" d="{escape(tag, quote=True)}"/>
</svg>
'''
output = ROOT / 'web/public/art/logo.svg'
output.write_text(svg)
print(f'Created {output.relative_to(ROOT)} ({width} × 144, transparent, outlined lettering)')
