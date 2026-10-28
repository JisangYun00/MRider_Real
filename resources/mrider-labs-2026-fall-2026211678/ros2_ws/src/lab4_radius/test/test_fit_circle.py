import math

from lab4_radius.radius_meter import fit_circle, fit_circle_center


def test_fit_recovers_known_radius_off_origin():
    pts = [(3 + 1.52 * math.cos(t / 10), -2 + 1.52 * math.sin(t / 10)) for t in range(63)]
    assert abs(fit_circle(pts) - 1.52) < 1e-9
    cx, cy, _ = fit_circle_center(pts)
    assert abs(cx - 3) < 1e-9 and abs(cy + 2) < 1e-9


def test_straight_line_is_infinite():
    assert fit_circle([(i, 0.0) for i in range(10)]) == float('inf')
