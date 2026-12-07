---
name: portfolio-ascii-cover
description: Turn a photo or illustration into an ASCII-art block for a portfolio cover or section divider, rendered as a monospace <pre> with an accessible label and a mobile fallback. Use when the user wants an ASCII or text-art portrait, cover image or decorative divider like the one on suryaa.xyz.
---

# ASCII cover art

suryaa.xyz uses a large ASCII-art rendering as its cover visual: a `<pre>` block of density characters at a tiny font size, with an `aria-label`. This skill generates the same kind of artwork from any image.

## Step 1: generate the text art (Python, Pillow)

Requires `pip install pillow`. Run it on the user's own image. Do not run it on images the user has not provided or does not have rights to.

```python
# make_ascii.py  -  usage: python make_ascii.py input.jpg 120 > art.txt
import sys
from PIL import Image

# dense -> light. On a light page, dense characters read as dark ink.
RAMP = "$@%#*+=-:;,. "

def to_ascii(path: str, cols: int = 120, aspect: float = 0.5, invert: bool = False) -> str:
    img = Image.open(path).convert("L")           # greyscale
    w, h = img.size
    rows = max(1, round(cols * (h / w) * aspect))  # monospace cells are ~2x taller than wide
    img = img.resize((cols, rows))
    ramp = RAMP[::-1] if invert else RAMP
    lines = []
    for y in range(rows):
        line = []
        for x in range(cols):
            v = img.getpixel((x, y))               # 0..255
            line.append(ramp[min(len(ramp) - 1, v * len(ramp) // 256)])
        lines.append("".join(line).rstrip())
    return "\n".join(lines)

if __name__ == "__main__":
    cols = int(sys.argv[2]) if len(sys.argv) > 2 else 120
    print(to_ascii(sys.argv[1], cols))
```

Tips:
- Increase contrast and crop to the subject first. Flat images turn into grey mush.
- Use 80-100 columns for a mobile cover, 140-180 for desktop.
- Set `invert=True` if the subject is dark on a light background and comes out inverted.

## Step 2: render it

```html
<pre class="ascii" role="img" aria-label="Portrait of [name], rendered in ASCII characters">
...paste art.txt here...
</pre>
```

```css
.ascii {
  margin: 0;
  font-family: var(--ff-mono, ui-monospace, monospace);
  font-size: 8px;            /* tune so the block fills its column */
  line-height: 1;
  letter-spacing: 0;
  white-space: pre;
  overflow: hidden;
  color: var(--ink, #111);
  user-select: none;
}
@media (max-width: 768px) { .ascii { font-size: 5px; } }
@media (prefers-reduced-motion: no-preference) {
  .ascii.reveal { animation: ascii-in .42s cubic-bezier(.16,1,.3,1) both; }
  @keyframes ascii-in { from { opacity: 0; filter: blur(2px); } to { opacity: 1; filter: none; } }
}
```

Use a `.reveal` class only where a reveal makes sense (the cover), so it does not replay on every scroll.

## Accessibility and performance

- `role="img"` plus `aria-label` describes the picture. Screen readers skip the characters otherwise.
- Keep the art under about 20 KB. Larger text blocks slow down paint on mobile.
- Provide a real `<img>` alt text in the page metadata (for social cards), because the art is not an image for crawlers.
- Do not put the art in an `aria-hidden` block with no text alternative.

## Checklist

- [ ] Art generated from a user-supplied image they have rights to.
- [ ] Font size tuned so no lines wrap (`white-space: pre`).
- [ ] Mobile size set; no horizontal scroll on a 375px viewport.
- [ ] `aria-label` names the subject.
