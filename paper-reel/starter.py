"""Paper-cut starter: turns a picture with a clear background into a moving torn-paper scene.
Needs: pip install numpy opencv-python, and ffmpeg.
Run:   python starter.py picture.png "BIG WORD" out.mp4        (no picture? it draws a paper star)"""
import subprocess, sys
import cv2, numpy as np

W, H, FPS, SECONDS = 1080, 1920, 30, 3
rng = np.random.default_rng(3)

def noise(h, w, size):                       # soft random bumps, 0 to 1
    n = cv2.resize(rng.random((h // size + 2, w // size + 2)).astype("f4"), (w, h), interpolation=cv2.INTER_CUBIC)
    return np.clip(n, 0, 1)

def paper(rgb, h=H, w=W):                    # crumpled coloured paper: sharp folds, lit from one side
    bumps = sum(k * abs(2 * noise(h, w, z) - 1) for z, k in ((330, 1.), (150, .5), (70, .22)))
    light = cv2.GaussianBlur(bumps, (0, 0), 3)
    light = np.roll(light, -4, 1) + np.roll(light, -4, 0) - 2 * light
    light = 1 + .055 * np.clip(light / (light.std() + 1e-6), -2.5, 2.5) + .03 * (rng.random((h, w)).astype("f4") - .5)
    return np.clip(np.array(rgb, "f4") * light[..., None], 0, 255)

def torn(rgba, rim=16):                      # white torn edge around a cutout
    p = rim * 4
    a = cv2.copyMakeBorder(rgba, p, p, p, p, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0)).astype("f4")
    alpha = a[..., 3] / 255
    far = cv2.distanceTransform((alpha < .5).astype("u1"), cv2.DIST_L2, 5)
    edge = np.clip(rim * (.4 + 1.1 * noise(*alpha.shape, 14)) - far + .5, 0, 1)
    out = 245 * (1 - alpha[..., None]) + a[..., :3] * alpha[..., None]
    return np.dstack([out, np.maximum(edge, alpha) * 255])

def put(scene, piece, x, y, scale=1., turn=0.):  # paste a piece with its shadow, x and y are its middle
    h, w = piece.shape[:2]
    m = cv2.getRotationMatrix2D((w / 2, h / 2), turn, scale); m[:, 2] += (x - w / 2, y - h / 2)
    # colours are multiplied by alpha first, so the edges stay clean
    a = piece[..., 3:] / 255
    big = cv2.warpAffine(np.dstack([piece[..., :3] * a, a]).astype("f4"), m, (W, H), flags=cv2.INTER_AREA)
    small = cv2.resize(big[..., 3], (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    shade = cv2.resize(cv2.GaussianBlur(small, (0, 0), 4), (W, H))
    shade = cv2.warpAffine(shade, np.float32([[1, 0, 14], [0, 1, 20]]), (W, H))
    return scene * (1 - .4 * shade[..., None]) * (1 - big[..., 3:]) + big[..., :3]

def word(text, rgb):                         # a big word cut out of paper
    size = cv2.getTextSize(text, cv2.FONT_HERSHEY_DUPLEX, 7, 38)[0]
    k = min(1.6, 900 / size[0]); w, h = size[0] + 80, size[1] + 120
    mask = np.zeros((h, w), "u1"); cv2.putText(mask, text, (40, h - 60), cv2.FONT_HERSHEY_DUPLEX, 7, 255, 38, cv2.LINE_AA)
    return cv2.resize(torn(np.dstack([paper(rgb, h, w), mask]).astype("u1"), 14), None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)

def star():
    a = np.arange(10) * np.pi / 5 - np.pi / 2; r = np.where(np.arange(10) % 2, 170, 400)
    pts = np.stack([420 + r * np.cos(a), 420 + r * np.sin(a)], 1).astype("i4")
    mask = np.zeros((840, 840), "u1"); cv2.fillPoly(mask, [pts], 255, cv2.LINE_AA)
    return np.dstack([paper((240, 180, 40), 840, 840), mask]).astype("u1")

def land(t, start):                          # 0 before the beat, overshoots, settles at 1
    x = (t - start) / .3
    return 0 if x <= 0 else 1 if x >= 1 else 1 + 1.7 * (x - 1) ** 3 + .7 * (x - 1) ** 2 if x > .2 else x * 1.6

def main():
    pic = sys.argv[1] if len(sys.argv) > 1 else ""; text = sys.argv[2] if len(sys.argv) > 2 else "HELLO"; out = sys.argv[3] if len(sys.argv) > 3 else "out.mp4"
    if pic:
        im = cv2.imread(pic, cv2.IMREAD_UNCHANGED)
        if im is None or im.ndim < 3 or im.shape[2] != 4: sys.exit("Use a PNG with a clear (transparent) background.")
        im = cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA)
    else: im = star()
    k = min(900 / im.shape[1], 1150 / im.shape[0]); im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
    back, thing, title = paper((40, 110, 160)), torn(im), word(text, (245, 200, 60))
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for f in range(FPS * SECONDS):
        t = f / FPS; step = int(t * 12) / 12     # it moves 12 times a second, like stop motion
        scene = put(back, thing, W / 2, 1180 - 40 * abs(np.sin(step * np.pi * 2)), 1, 5 * np.sin(step * np.pi * 2))
        s = land(t, .5)
        if s > 0: scene = put(scene, title, W / 2, 380, s, -3)
        ff.stdin.write(np.clip(scene, 0, 255).astype("u1").tobytes())
    ff.stdin.close()
    if ff.wait(): sys.exit("ffmpeg could not write the video.")
    print("Made", out)

if __name__ == "__main__": main()
