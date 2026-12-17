import cv2, numpy as np
from cut5 import cutout

im, m = cutout('/mnt/user-data/uploads/Jewlery/IMG-20261216-WA0103.jpg')
H, W = im.shape[:2]
ys, xs = np.where(m>0)
y0,y1,x0,x1 = ys.min(), ys.max(), xs.min(), xs.max()
pad = int(0.04*(x1-x0))
y0=max(0,y0-pad); x0=max(0,x0-pad); y1=min(H,y1+pad); x1=min(W,x1+pad)
crop = im[y0:y1, x0:x1]
cm = m[y0:y1, x0:x1]
cm_f = cv2.GaussianBlur((cm*255).astype(np.uint8), (0,0), 2.2).astype(np.float32)/255.0

bgs = ['lux_champagne_satin.jpg','lux_rose_marble.jpg','lux_ivory_silk.jpg','lux_charcoal_velvet.jpg','lux_taupe_satin.jpg']

def composite(bg_path, out_path):
    bg = cv2.imread(bg_path)
    S = bg.shape[0]
    ch, cw = crop.shape[:2]
    scale = (S*0.86) / max(ch, cw)
    nw, nh = int(cw*scale), int(ch*scale)
    crop_r = cv2.resize(crop, (nw, nh), interpolation=cv2.INTER_LANCZOS4)
    mask_r = cv2.resize(cm_f, (nw, nh), interpolation=cv2.INTER_LANCZOS4)
    ox = (S - nw)//2
    oy = (S - nh)//2 - int(S*0.01)
    out = bg.copy().astype(np.float32)
    shadow = np.zeros((S,S), np.float32)
    sm = (mask_r>0.4).astype(np.uint8)*255
    shadow[oy+int(nh*0.02):oy+int(nh*0.02)+nh, ox:ox+nw] = np.maximum(
        shadow[oy+int(nh*0.02):oy+int(nh*0.02)+nh, ox:ox+nw], sm)
    shadow = cv2.GaussianBlur(shadow, (0,0), S*0.012)
    out -= (shadow[...,None]/255.0)*22
    roi = out[oy:oy+nh, ox:ox+nw]
    a = mask_r[...,None]
    roi[:] = roi*(1-a) + crop_r.astype(np.float32)*a
    out[oy:oy+nh, ox:ox+nw] = roi
    out = np.clip(out, 0, 255).astype(np.uint8)
    cv2.imwrite(out_path, out, [cv2.IMWRITE_JPEG_QUALITY, 95])

for bg in bgs:
    composite(bg, 'samp_'+bg)
print('done')
