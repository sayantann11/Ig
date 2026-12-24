import numpy as np
from PIL import Image
def lin(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
def tone(x, ex=1.0):                      # gentle film curve, keeps fabric colours honest
    x = np.maximum(x * ex, 0); a = .8; y = np.where(x < a, x, a + (1 - a) * (1 - np.exp(-(x - a) / (1 - a)))); return np.where(y > .0031308, 1.055 * np.maximum(y, 1e-9) ** (1 / 2.4) - .055, 12.92 * y)
def picture(npz, col, ex=1.0): d = np.load(npz); a, b = d["a"].astype("f4"), d["b"].astype("f4"); return Image.fromarray((np.clip(tone(a + (b - a) * lin(col).astype("f4"), ex), 0, 1) * 255 + .5).astype("u1"))
