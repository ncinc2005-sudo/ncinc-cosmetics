import cv2, numpy as np

def cutout(path, s_thresh=58, v_thresh=110, dark_near=22):
    im = cv2.imread(path)
    H, W = im.shape[:2]
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
    s, v = hsv[...,1], hsv[...,2]
    sat_mask = (s > s_thresh).astype(np.uint8)
    dark_mask = (v < v_thresh).astype(np.uint8)
    # only keep dark pixels that are near a saturated (colorful/metal) pixel,
    # so isolated shadows on the backdrop don't get pulled in as foreground
    near = cv2.dilate(sat_mask, np.ones((dark_near, dark_near), np.uint8))
    dark_mask = dark_mask & near
    m = (sat_mask | dark_mask).astype(np.uint8)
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
    im, m = cutout('/mnt/user-data/uploads/Jewlery/IMG-20261217-WA0083.jpg')
    ov = im.copy()
    ov[m==0] = (ov[m==0]*0.3+np.array([0,255,0])*0.7).astype(np.uint8)
    cv2.imwrite('chk_mask_0083b.jpg', cv2.resize(ov,(700,int(700*ov.shape[0]/ov.shape[1]))))
