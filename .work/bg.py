import cv2, numpy as np, random

def jewelry_bg(S=1600, seed=11):
    rng = random.Random(seed)
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    cx, cy = S*0.45, S*0.36
    d = np.sqrt((xx-cx)**2 + (yy-cy)**2) / (S*0.85)
    d = np.clip(d, 0, 1)
    t = d[..., None]
    c_hi  = np.array([222, 213, 238], np.float32)
    c_mid = np.array([196, 185, 224], np.float32)
    c_lo  = np.array([163, 155, 206], np.float32)
    img = (c_hi + (c_lo - c_hi) * np.clip(t, 0, 1)**1.1).astype(np.float32)

    # a modest number of large, very soft diffuse glows (true out-of-focus bokeh)
    canvas = np.zeros((S, S, 3), np.float32)
    for _ in range(26):
        r = rng.uniform(S*0.030, S*0.075)
        x = rng.uniform(0, S); y = rng.uniform(0, S)
        bright = rng.uniform(0.10, 0.30)
        pick = rng.random()
        col = (np.array([150,195,255],np.float32) if pick < 0.5 else
               np.array([236,232,242],np.float32))
        pad = int(r*2.6)+4
        tile = np.zeros((pad*2, pad*2, 3), np.float32)
        cv2.circle(tile, (pad, pad), int(r), (col*bright).tolist(), -1, lineType=cv2.LINE_AA)
        tile = cv2.GaussianBlur(tile, (0,0), r*0.5)
        x0,y0 = int(x-pad), int(y-pad)
        xs,ys = max(0,x0), max(0,y0); xe,ye = min(S,x0+pad*2), min(S,y0+pad*2)
        if xe<=xs or ye<=ys: continue
        tx0,ty0 = xs-x0, ys-y0
        canvas[ys:ye, xs:xe] += tile[ty0:ty0+(ye-ys), tx0:tx0+(xe-xs)]
    img = np.clip(img + canvas, 0, 255)

    # a modest number of small-medium soft bokeh circles, low opacity, spread out
    canvas2 = np.zeros((S, S, 3), np.float32)
    for _ in range(90):
        r = rng.uniform(S*0.006, S*0.020)
        x = rng.uniform(0, S); y = rng.uniform(0, S)
        bright = rng.uniform(0.18, 0.45)
        pick = rng.random()
        col = (np.array([150,195,255],np.float32) if pick < 0.5 else
               np.array([236,232,242],np.float32))
        pad = int(r*2.6)+4
        tile = np.zeros((pad*2, pad*2, 3), np.float32)
        cv2.circle(tile, (pad, pad), max(1,int(r)), (col*bright).tolist(), -1, lineType=cv2.LINE_AA)
        tile = cv2.GaussianBlur(tile, (0,0), max(0.9, r*0.28))
        x0,y0 = int(x-pad), int(y-pad)
        xs,ys = max(0,x0), max(0,y0); xe,ye = min(S,x0+pad*2), min(S,y0+pad*2)
        if xe<=xs or ye<=ys: continue
        tx0,ty0 = xs-x0, ys-y0
        canvas2[ys:ye, xs:xe] += tile[ty0:ty0+(ye-ys), tx0:tx0+(xe-xs)]
    img = np.clip(img + canvas2, 0, 255)

    # fine sparkle dust, sparse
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

if __name__ == '__main__':
    cv2.imwrite('jewelry_bg.jpg', jewelry_bg(1600), [cv2.IMWRITE_JPEG_QUALITY, 95])
