#!/usr/bin/env python3
"""產生 App 圖示（像素風購物車，橘色圓角底），只用 Python 標準庫。
用法: python3 tools/gen-icons.py"""
import os, struct, zlib

# 16x16 像素圖：. 透明(顯示底色) W 白色 D 深色
ART = [
    "................",
    ".WW.............",
    "..W.............",
    "..W.............",
    "..WWWWWWWWWWWW..",
    "...WWWWWWWWWWW..",
    "...WWWWWWWWWW...",
    "....WWWWWWWWW...",
    "....WWWWWWWW....",
    ".....WWWWWWW....",
    "................",
    "....DD....DD....",
    "...DDDD..DDDD...",
    "...DDDD..DDDD...",
    "....DD....DD....",
    "................",
]
BG = (255, 138, 61, 255)      # #FF8A3D
WHITE = (255, 255, 255, 255)
DARK = (74, 48, 28, 255)
TRANSPARENT = (0, 0, 0, 0)

def make_png(size, radius_ratio):
    radius = size * radius_ratio
    rows = []
    for y in range(size):
        row = bytearray([0])  # filter type 0
        for x in range(size):
            # 圓角矩形判定
            cx = min(max(x, radius), size - radius)
            cy = min(max(y, radius), size - radius)
            inside = (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2 or (radius <= x < size - radius) or (radius <= y < size - radius)
            if not inside:
                px = TRANSPARENT
            else:
                # 購物車圖案置中，佔 80%
                pad = size * 0.1
                gx = int((x - pad) / (size * 0.8) * 16)
                gy = int((y - pad) / (size * 0.8) * 16)
                if 0 <= gx < 16 and 0 <= gy < 16:
                    c = ART[gy][gx]
                    px = WHITE if c == 'W' else DARK if c == 'D' else BG
                else:
                    px = BG
            row += bytes(px)
        rows.append(bytes(row))
    raw = b''.join(rows)

    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))

    png = b'\x89PNG\r\n\x1a\n'
    png += chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(raw, 9))
    png += chunk(b'IEND', b'')
    return png

out = os.path.join(os.path.dirname(__file__), '..', 'img', 'icons')
os.makedirs(out, exist_ok=True)
for name, size, r in [('icon-192.png', 192, 0.22), ('icon-512.png', 512, 0.22), ('apple-touch-icon.png', 180, 0.0)]:
    with open(os.path.join(out, name), 'wb') as f:
        f.write(make_png(size, r))
    print(name, 'OK')
