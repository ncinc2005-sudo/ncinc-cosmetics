import cv2, numpy as np
from cut6 import cutout as _cutout_base

def cutout(path, s_thresh=58, v_thresh=110, dark_near=22, iso_gap=260, iso_area=5000):
    im, m = _cutout_base(path, s_thresh, v_thresh, dark_near)
    H, W = im.shape[:2]
    n, lbl, stats, cent = cv2.connectedComponentsWithStats(m, 8)
    if n <= 2:
        return im, m
    # main cluster = union bbox of the few largest components
    order = sorted(range(1, n), key=lambda i: -stats[i, cv2.CC_STAT_AREA])
    areas = [stats[i, cv2.CC_STAT_AREA] for i in order]
    big_total = sum(areas)
    main_ids = []
    running = 0
    for i in order:
        main_ids.append(i)
        running += stats[i, cv2.CC_STAT_AREA]
        if running > big_total*0.6:
            break
    xs0 = min(stats[i, cv2.CC_STAT_LEFT] for i in main_ids)
    ys0 = min(stats[i, cv2.CC_STAT_TOP] for i in main_ids)
    xs1 = max(stats[i, cv2.CC_STAT_LEFT]+stats[i, cv2.CC_STAT_WIDTH] for i in main_ids)
    ys1 = max(stats[i, cv2.CC_STAT_TOP]+stats[i, cv2.CC_STAT_HEIGHT] for i in main_ids)
    keep = set(main_ids)
    for i in order:
        if i in keep: continue
        x,y,w,h,a = stats[i]
        cx, cy = x+w/2, y+h/2
        # distance from this component's bbox to the main cluster bbox
        dx = max(xs0-(x+w), x-xs1, 0)
        dy = max(ys0-(y+h), y-ys1, 0)
        dist = (dx**2+dy**2)**0.5
        if a >= iso_area or dist <= iso_gap:
            keep.add(i)
    m2 = np.isin(lbl, list(keep)).astype(np.uint8)
    return im, m2

if __name__ == '__main__':
    import sys
    im, m = cutout(sys.argv[1] if len(sys.argv)>1 else '/mnt/user-data/uploads/Jewlery/IMG-20261217-WA0083.jpg')
    ov = im.copy()
    ov[m==0] = (ov[m==0]*0.3+np.array([0,255,0])*0.7).astype(np.uint8)
    cv2.imwrite('chk_iso.jpg', cv2.resize(ov,(700,int(700*ov.shape[0]/ov.shape[1]))))
