import cv2, numpy as np, random

def jewelry_bg(S=1600, seed=11, hi=(222,213,238), mid=(196,185,224), lo=(163,155,206),
               warm=(150,195,255), cream=(236,232,242)):
    rng = random.Random(seed)
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    cx, cy = S*0.45, S*0.36
    d = np.sqrt((xx-cx)**2 + (yy-cy)**2) / (S*0.85)
    d = np.clip(d, 0, 1)
    t = d[..., None]
    c_hi, c_mid, c_lo = np.array(hi,np.float32), np.array(mid,np.float32), np.array(lo,np.float32)
    img = (c_hi + (c_lo - c_hi) * np.clip(t, 0, 1)**1.1).astype(np.float32)

    def blob(canvas, r, x, y, bright, col):
        pad = int(r*2.6)+4
        tile = np.zeros((pad*2, pad*2, 3), np.float32)
        cv2.circle(tile, (pad, pad), max(1,int(r)), (np.array(col,np.float32)*bright).tolist(), -1, lineType=cv2.LINE_AA)
        tile = cv2.GaussianBlur(tile, (0,0), max(0.9, r*0.3))
        x0,y0 = int(x-pad), int(y-pad)
        xs,ys = max(0,x0), max(0,y0); xe,ye = min(S,x0+pad*2), min(S,y0+pad*2)
        if xe<=xs or ye<=ys: return
        tx0,ty0 = xs-x0, ys-y0
        canvas[ys:ye, xs:xe] += tile[ty0:ty0+(ye-ys), tx0:tx0+(xe-xs)]

    canvas = np.zeros((S, S, 3), np.float32)
    for _ in range(26):
        r = rng.uniform(S*0.030, S*0.075)
        x = rng.uniform(0, S); y = rng.uniform(0, S)
        bright = rng.uniform(0.10, 0.30)
        col = warm if rng.random()<0.5 else cream
        blob(canvas, r, x, y, bright*(60/60), col)
    img = np.clip(img + canvas, 0, 255)

    canvas2 = np.zeros((S, S, 3), np.float32)
    for _ in range(90):
        r = rng.uniform(S*0.006, S*0.020)
        x = rng.uniform(0, S); y = rng.uniform(0, S)
        bright = rng.uniform(0.18, 0.45)
        col = warm if rng.random()<0.5 else cream
        blob(canvas2, r, x, y, bright, col)
    img = np.clip(img + canvas2, 0, 255)

    spark = np.zeros((S, S, 3), np.float32)
    cell = S // 18
    for gy in range(0, S, cell):
        for gx in range(0, S, cell):
            if rng.random() < 0.3:
                x = gx + rng.uniform(0, cell); y = gy + rng.uniform(0, cell)
                r = rng.uniform(S*0.0010, S*0.0026); b = rng.uniform(120, 210)
                cv2.circle(spark, (int(x), int(y)), max(1,int(r)), (b, b*0.99, b*0.95), -1, lineType=cv2.LINE_AA)
    spark = cv2.GaussianBlur(spark, (0,0), 0.7)
    img = np.clip(img + spark, 0, 255)

    vig = 1 - 0.14 * np.clip(d, 0, 1)**1.7
    img = np.clip(img * vig[..., None], 0, 255)
    noise = np.random.default_rng(seed).normal(0, 1.8, (S, S, 1)).astype(np.float32)
    return np.clip(img + noise, 0, 255).astype(np.uint8)

variants = {
    'bg_rosegold.jpg':  dict(seed=11, hi=(222,213,238), mid=(196,185,224), lo=(163,155,206), warm=(150,195,255), cream=(236,232,242)),
    'bg_champagne.jpg': dict(seed=23, hi=(214,224,243), mid=(176,205,232), lo=(132,178,214), warm=(150,210,255), cream=(240,238,236)),
    'bg_blush.jpg':     dict(seed=37, hi=(226,208,247), mid=(208,178,235), lo=(176,142,214), warm=(200,180,255), cream=(238,228,244)),
    'bg_copper.jpg':    dict(seed=5,  hi=(205,200,235), mid=(158,160,205), lo=(108,115,165), warm=(120,170,245), cream=(220,214,228)),
    'bg_ivorygold.jpg': dict(seed=41, hi=(232,232,244), mid=(205,215,236), lo=(165,185,220), warm=(150,205,255), cream=(244,242,238)),
}
for fn, kw in variants.items():
    cv2.imwrite(fn, jewelry_bg(1600, **kw), [cv2.IMWRITE_JPEG_QUALITY, 95])
print("done")
