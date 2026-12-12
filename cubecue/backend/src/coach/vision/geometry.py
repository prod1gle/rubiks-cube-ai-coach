"""Shared sticker-envelope geometry for scan and camera assistance."""

from math import atan2, degrees, hypot

import cv2
import numpy as np

RECTIFIED_SIZE = 600
STICKER_PATCH_FRACTION = 0.065


def _grid_covers_samples(stickers, transform):
    """Require a separate physical region around each rectified sample patch."""
    polygons = [
        cv2.perspectiveTransform(polygon.astype(np.float32), transform) for _, polygon in stickers
    ]
    radius = hypot(1, 1) * round(RECTIFIED_SIZE * STICKER_PATCH_FRACTION) + 1
    matched = set()
    for row in range(3):
        for col in range(3):
            center = ((col + 0.5) * RECTIFIED_SIZE / 3, (row + 0.5) * RECTIFIED_SIZE / 3)
            containing = [
                i
                for i, contour in enumerate(polygons)
                if cv2.pointPolygonTest(contour, center, True) >= radius
            ]
            if len(containing) != 1 or containing[0] in matched:
                return False
            matched.add(containing[0])
    return True


def pose_is_uncertain(pose):
    """Common conservative orientation and sharpness checks."""
    return (
        abs(pose["roll_degrees"]) > 15
        or pose["reprojection_rmse_px"] > 6
        or pose["blur_score"] < 35
    )


def face_pose(frame, *, require_grid=False):
    """Estimate a sticker-envelope plane. Intrinsics are approximate, not calibrated.

    No color-only method can recover the in-plane cube axes on every face;
    face identity/roll convention still needs the user's orientation lock.
    """
    h, w = frame.shape[:2]
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    mask = ((hsv[:, :, 2] > 60) & ((hsv[:, :, 1] > 55) | (hsv[:, :, 2] > 150))).astype(
        np.uint8
    ) * 255
    # Limit distractors outside the same central region as guided scanning.
    min_x, max_x = round(w * 0.12), round(w * 0.88)
    min_y, max_y = round(h * 0.12), round(h * 0.88)
    roi = np.zeros_like(mask)
    roi[min_y:max_y, min_x:max_x] = 255
    mask &= roi
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    stickers = []
    for contour in contours:
        area = cv2.contourArea(contour)
        if not 0.008 * h * w < area < 0.12 * h * w:
            continue
        polygon = cv2.approxPolyDP(contour, 0.04 * cv2.arcLength(contour, True), True)
        if len(polygon) == 4 and cv2.isContourConvex(polygon):
            if require_grid:
                x, y, width, height = cv2.boundingRect(contour)
                if x <= min_x or y <= min_y or x + width >= max_x or y + height >= max_y:
                    return None, "Part of the face is cut off. Move it fully inside the guide."
            stickers.append((area, polygon))
    if len(stickers) != 9:
        return (
            None,
            (
                "Nine sticker regions are not visible. Uncover the face, slow "
                "down, and realign the grid."
            ),
        )
    areas = [s[0] for s in stickers]
    if min(areas) / max(areas) < 0.35:
        return (
            None,
            "Sticker geometry is inconsistent or heavily tilted. Hold one face toward the camera.",
        )
    hull = cv2.convexHull(np.concatenate([s[1] for s in stickers]))
    outline = cv2.approxPolyDP(hull, 0.04 * cv2.arcLength(hull, True), True)
    if len(outline) != 4:
        return None, "Face outline is ambiguous. Remove hands and background distractions."
    points = outline.reshape(4, 2).astype(np.float32)
    sums, differences = points.sum(axis=1), np.diff(points, axis=1).ravel()
    quad = np.array(
        [
            points[sums.argmin()],
            points[differences.argmin()],
            points[sums.argmax()],
            points[differences.argmax()],
        ],
        np.float32,
    )
    if len(np.unique(quad, axis=0)) != 4:
        return None, "Face corners are ambiguous. Realign to the guide."
    roll = degrees(atan2(float(quad[1, 1] - quad[0, 1]), float(quad[1, 0] - quad[0, 0])))
    edge = RECTIFIED_SIZE - 1
    transform = cv2.getPerspectiveTransform(
        quad, np.array([[0, 0], [edge, 0], [edge, edge], [0, edge]], np.float32)
    )
    if require_grid and not _grid_covers_samples(stickers, transform):
        return None, "Nine regions do not form a clear sticker grid. Recenter one face."
    warped = cv2.warpPerspective(frame, transform, (RECTIFIED_SIZE, RECTIFIED_SIZE))
    blur = float(cv2.Laplacian(cv2.cvtColor(warped, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var())
    intrinsic = np.array([[max(h, w), 0, w / 2], [0, max(h, w), h / 2], [0, 0, 1]], dtype=float)
    objects = np.array([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], dtype=float)
    ok, rvec, tvec = cv2.solvePnP(
        objects, quad.astype(float), intrinsic, None, flags=cv2.SOLVEPNP_ITERATIVE
    )
    if not ok or not np.isfinite(rvec).all() or not np.isfinite(tvec).all():
        return None, "Plane pose could not be estimated. Realign and retry."
    projection, _ = cv2.projectPoints(objects, rvec, tvec, intrinsic, None)
    error = float(np.sqrt(np.mean((projection.reshape(4, 2) - quad) ** 2)))
    return {
        "quad": (quad / np.array([w, h])).tolist(),
        "roll_degrees": roll,
        "rvec": rvec.ravel().tolist(),
        "tvec_face_units": tvec.ravel().tolist(),
        "reprojection_rmse_px": error,
        "blur_score": blur,
        "intrinsics": (
            "Approximate focal=max(width,height), zero distortion; not camera calibrated."
        ),
        "orientation_source": (
            "User-locked face and adjacent-center directions; axes not "
            "inferred from hidden stickers."
        ),
        "warped": warped,
    }, None
