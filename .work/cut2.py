import cv2, numpy as np

def cutout(path):
    im = cv2.imread(path)
    H, W = im.shape[:2]
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
    s, v = hsv[...,1], hsv[...,2]
    m = ((s > 40) | (v < 110)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9,9),np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5,5),np.uint8))
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    areas = stats[1:, cv2.CC_STAT_AREA]
    keep_ids = [i+1 for i,a in enumerate(areas) if a > 400]
    m2 = np.isin(lbl, keep_ids).astype(np.uint8)
    # fill small holes inside kept blobs
    cnts,_ = cv2.findContours(m2, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    filled = np.zeros_like(m2)
    cv2.drawContours(filled, cnts, -1, 1, -1)
    return im, filled.astype(np.uint8)

if __name__ == '__main__':
    im, m = cutout('/mnt/user-data/uploads/Jewlery/IMG-20261216-WA0103.jpg')
    ov = im.copy()
    ov[m==0] = (ov[m==0]*0.35 + np.array([0,255,0])*0.65).astype(np.uint8)
    cv2.imwrite('cut_check.jpg', cv2.resize(ov,(700, int(700*ov.shape[0]/ov.shape[1]))))
