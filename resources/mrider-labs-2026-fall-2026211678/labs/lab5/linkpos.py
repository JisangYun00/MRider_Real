"""Print every link's x in base_link frame for two expanded URDFs, and how far it moved.

Usage: python3 labs/lab5/linkpos.py before.urdf after.urdf
"""
import math
import sys

import defusedxml.ElementTree as ET


def rot(r, p, y):
    """Roll-pitch-yaw to a 3x3 rotation matrix (URDF convention)."""
    cr, sr, cp, sp = math.cos(r), math.sin(r), math.cos(p), math.sin(p)
    cy, sy = math.cos(y), math.sin(y)
    return [[cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr],
            [sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr],
            [-sp, cp * sr, cp * cr]]


def matmul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]


def apply(a, v):
    return [sum(a[i][k] * v[k] for k in range(3)) for i in range(3)]


def link_positions(path):
    """Position of every link in base_link frame, by chaining joint origins."""
    parent_of = {}
    for joint in ET.parse(path).findall('joint'):
        parent, child, origin = joint.find('parent'), joint.find('child'), joint.find('origin')
        if parent is None or child is None:
            continue
        xyz, rpy = '0 0 0', '0 0 0'
        if origin is not None:
            xyz, rpy = origin.get('xyz', xyz), origin.get('rpy', rpy)
        parent_of[child.get('link')] = (parent.get('link'),
                                        [float(t) for t in xyz.split()],
                                        rot(*[float(t) for t in rpy.split()]))

    def pose(link):
        if link not in parent_of:                   # the root, base_link
            return [0.0, 0.0, 0.0], rot(0, 0, 0)
        parent, xyz, r = parent_of[link]
        p, pr = pose(parent)
        return [a + b for a, b in zip(p, apply(pr, xyz), strict=True)], matmul(pr, r)

    return {link: pose(link)[0] for link in parent_of}


def main():
    before, after = link_positions(sys.argv[1]), link_positions(sys.argv[2])
    for link in sorted(before):
        x0, x1 = before[link][0], after[link][0]
        print(f'{link:26s} x: {x0:.4f} -> {x1:.4f}   moved {(x1 - x0) * 100:+.1f} cm')


if __name__ == '__main__':
    main()
