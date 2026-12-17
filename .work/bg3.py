import cv2, numpy as np

def luxury_bg(S=1600, hi=(235,230,245), lo=(205,195,225), sweep=(255,250,250), sweep_amt=0.10,
              vig=0.20, grain=1.4, seed=1):
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    # smooth diagonal gradient, light source upper-left
    cx, cy = S*0.30, S*0.22
    d = np.sqrt((xx-cx)**2 + (yy-cy)**2) / (S*0.95)
    d = np.clip(d, 0, 1)
    t = d[..., None]
    c_hi, c_lo = np.array(hi,np.float32), np.array(lo,np.float32)
    img = (c_hi + (c_lo - c_hi) * np.clip(t,0,1)**1.3).astype(np.float32)

    # a single soft diagonal satin light-sweep band
    ang = np.deg2rad(32)
    proj = (xx*np.cos(ang) + yy*np.sin(ang)) / S
    band = np.exp(-((proj-0.38)**2)/(2*0.11**2))
    img += band[...,None]*np.array(sweep,np.float32)*sweep_amt

    # gentle vignette
    vg = 1 - vig*np.clip(d,0,1)**1.8
    img = np.clip(img*vg[...,None], 0, 255)

    noise = np.random.default_rng(seed).normal(0, grain, (S,S,1)).astype(np.float32)
    return np.clip(img+noise, 0, 255).astype(np.uint8)

variants = {
    'lux_champagne_satin.jpg': dict(hi=(222,228,247), lo=(170,190,225), sweep=(255,252,248), sweep_amt=0.12, vig=0.22, seed=2),
    'lux_rose_marble.jpg':     dict(hi=(228,218,240), lo=(195,178,212), sweep=(250,245,250), sweep_amt=0.10, vig=0.20, seed=3),
    'lux_ivory_silk.jpg':      dict(hi=(240,240,248), lo=(214,214,230), sweep=(255,255,252), sweep_amt=0.10, vig=0.16, seed=4),
    'lux_charcoal_velvet.jpg': dict(hi=(70,68,78), lo=(18,16,20), sweep=(140,130,120), sweep_amt=0.18, vig=0.30, seed=5),
    'lux_taupe_satin.jpg':     dict(hi=(205,210,222), lo=(150,160,178), sweep=(240,238,235), sweep_amt=0.10, vig=0.22, seed=6),
}
for fn, kw in variants.items():
    cv2.imwrite(fn, luxury_bg(1600, **kw), [cv2.IMWRITE_JPEG_QUALITY, 95])
print("done")
