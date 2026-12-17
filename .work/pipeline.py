import cv2, numpy as np, sys
from cut7 import cutout

BG = cv2.imread('lux_silver_white.jpg')
S = BG.shape[0]

def process(src, out_name, scale_frac=0.86, extra_crop=None):
    im, m = cutout(src)
    H, W = im.shape[:2]
    if extra_crop:
        x0e,y0e,x1e,y1e = extra_crop
        mm = np.zeros_like(m); mm[y0e:y1e, x0e:x1e] = 1
        m = m & mm
    ys, xs = np.where(m>0)
    y0,y1,x0,x1 = ys.min(), ys.max(), xs.min(), xs.max()
    pad = int(0.04*(x1-x0))
    y0=max(0,y0-pad); x0=max(0,x0-pad); y1=min(H,y1+pad); x1=min(W,x1+pad)
    crop = im[y0:y1, x0:x1]
    cm = m[y0:y1, x0:x1]
    cm_f = cv2.GaussianBlur((cm*255).astype(np.uint8), (0,0), 2.2).astype(np.float32)/255.0
    ch, cw = crop.shape[:2]
    scale = (S*scale_frac) / max(ch, cw)
    nw, nh = int(cw*scale), int(ch*scale)
    crop_r = cv2.resize(crop, (nw, nh), interpolation=cv2.INTER_LANCZOS4)
    mask_r = cv2.resize(cm_f, (nw, nh), interpolation=cv2.INTER_LANCZOS4)
    ox = (S - nw)//2
    oy = (S - nh)//2 - int(S*0.01)
    out = BG.copy().astype(np.float32)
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
    cv2.imwrite(out_name, out, [cv2.IMWRITE_JPEG_QUALITY, 92])
    return out_name

if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    process(src, out)
