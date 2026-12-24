# Turns the light files into one picture per colour. python pack.py SHOPDIR   (skips what is not rendered yet)
import sys, os, re, json, subprocess; from tint import *
from concurrent.futures import ProcessPoolExecutor
SH = sys.argv[1]; js = subprocess.run(["node", "-e", f"import('{SH}/src/data.js').then(m=>console.log(JSON.stringify(m.ITEMS)))"], capture_output=True, text=True).stdout; ITEMS = json.loads(js); P = f"{SH}/public/p"; D = sys.argv[2] if len(sys.argv) > 2 else "out"
def one(a):
    id, v, n, hx = a; f = f"{D}/{id}-{v}.npz"; o = f"{P}/{id}-{v}-{n}.webp"
    if not os.path.exists(f) or (os.path.exists(o) and os.path.getmtime(o) > max(os.path.getmtime(f), os.path.getmtime("tint.py"))): return 0
    im = picture(f, hx, 1.12)
    if v == "hero": im = im.crop((int(im.width * .085), 0, im.width, im.height))
    im.save(o, quality=84, method=5)
    if v == "main": im.resize((600, 600), 1).save(f"{P}/{id}-thumb-{n}.webp", quality=82, method=5)
    return 1
if __name__ == "__main__":
    jobs = [(i["id"], v, n, c["hex"]) for i in ITEMS for v in ("main", "front", "macro", "hero") for n, c in enumerate(i["cols"])]
    with ProcessPoolExecutor(4) as e: print(sum(e.map(one, jobs)), "pictures")
