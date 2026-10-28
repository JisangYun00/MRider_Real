"""Read an expanded URDF on stdin, move laser_joint's origin by +dx in x, print it.

The output is one YAML single-quoted string with the XML comments removed, ready
for `ros2 param set`, which parses its value as YAML (a comment's "Build with:"
otherwise reads as a mapping and the set fails).
"""
import re
import sys

dx = float(sys.argv[1])
urdf = sys.stdin.read()
joint = re.search(r'<joint name="laser_joint".*?</joint>', urdf, re.S)
if joint is None:
    sys.exit('laser_joint not found')
block = joint.group(0)
xyz = re.search(r'xyz="([^"]+)"', block)
if xyz is None:
    sys.exit('laser_joint has no origin xyz')
x, y, z = (float(v) for v in xyz.group(1).split())
moved = block.replace(xyz.group(0), f'xyz="{x + dx} {y} {z}"')
urdf = re.sub(r'<!--.*?-->', '', urdf.replace(block, moved), flags=re.S)
sys.stdout.write("'" + urdf.replace("'", "''") + "'")
