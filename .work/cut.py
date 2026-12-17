import cv2, numpy as np

def cutout(path):
    im = cv2.imread(path)
    H, W = im.shape[:2]
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
    # background sample from the four borders
    b = np.concatenate([lab[:15].reshape(-1,3), lab[-15:].reshape(-1,3), lab[:,:15].reshape(-1,3), lab[:,-15:].reshape(-1,3)])
    bc = np.median(b, 0)
    d = np.linalg.norm(lab - bc, axis=2)
    gm = np.full((H, W), cv2.GC_PR_BGD, np.uint8)
    gm[d > 10] = cv2.GC_PR_FGD
    gm[d > 22] = cv2.GC_FGD
    gm[:8] = gm[-8:] = gm[:, :8] = gm[:, -8:] = cv2.GC_BGD
    bg = np.zeros((1,65)); fg = np.zeros((1,65))
    cv2.grabCut(im, gm, None, bg, fg, 8, cv2.GC_INIT_WITH_MASK)
    m = ((gm==1)|(gm==3)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3,3), np.uint8))
    # keep largest connected components only
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    areas = stats[1:, cv2.CC_STAT_AREA]
    keep_ids = [i+1 for i,a in enumerate(areas) if a > 300]
    m2 = np.isin(lbl, keep_ids).astype(np.uint8)
    return im, m2

if __name__ == '__main__':
    im, m = cutout('/mnt/user-data/uploads/Jewlery/IMG-20261216-WA0103.jpg')
    ov = im.copy()
    ov[m==0] = (ov[m==0]*0.35 + np.array([0,255,0])*0.65).astype(np.uint8)
    cv2.imwrite('cut_check.jpg', cv2.resize(ov,(700, int(700*ov.shape[0]/ov.shape[1]))))
