import cv2, numpy as np

def cutout(path, s_thresh=58, v_thresh=110):
    im = cv2.imread(path)
    H, W = im.shape[:2]
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
    s, v = hsv[...,1], hsv[...,2]
    m = ((s > s_thresh) | (v < v_thresh)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7,7),np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3,3),np.uint8))
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    areas = stats[1:, cv2.CC_STAT_AREA]
    keep_ids = [i+1 for i,a in enumerate(areas) if a > 350]
    m = np.isin(lbl, keep_ids).astype(np.uint8)
    bgmask = (1-m).astype(np.uint8)
    nb, lblb, statsb, _ = cv2.connectedComponentsWithStats(bgmask, 8)
    for i in range(1, nb):
        x,y,w,h,area = statsb[i]
        touches_border = (x==0 or y==0 or x+w==W or y+h==H)
        if not touches_border and area < 900:
            m[lblb==i] = 1
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3,3),np.uint8))
    return im, m.astype(np.uint8)

if __name__ == '__main__':
    im, m = cutout('/mnt/user-data/uploads/Jewlery/IMG-20261216-WA0103.jpg')
    ov = im.copy()
    ov[m==0] = (ov[m==0]*0.35 + np.array([0,255,0])*0.65).astype(np.uint8)
    cv2.imwrite('cut_check3.jpg', cv2.resize(ov,(700, int(700*ov.shape[0]/ov.shape[1]))))
    H, W = im.shape[:2]
    ys, xs = np.where(m>0)
    y0,y1,x0,x1 = ys.min(), ys.max(), xs.min(), xs.max()
    pad = int(0.04*(x1-x0))
    y0=max(0,y0-pad); x0=max(0,x0-pad); y1=min(H,y1+pad); x1=min(W,x1+pad)
    crop = im[y0:y1, x0:x1]; mcrop = m[y0:y1, x0:x1]
    region = crop[540:660, 780:970].copy()
    mreg = mcrop[540:660, 780:970]
    region[mreg==1] = (region[mreg==1]*0.3 + np.array([0,0,255])*0.7).astype(np.uint8)
    cv2.imwrite('zoom_hole3.jpg', cv2.resize(region,(region.shape[1]*4,region.shape[0]*4)))
