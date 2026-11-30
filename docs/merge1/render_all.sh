#!/usr/bin/env bash
# Render every part on the Merge 1 slides, coloured by function group (build_slides.py GROUP).
#   caption bar: encoder FFB201 · steering angle sensor 005195 · sensor mount 767676
#   render hex is a lighter tint of each: studio lighting darkens the part, and this makes it read as the bar's colour
set -euo pipefail
cd "$(dirname "$0")/../.."
B=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
PY=${PY:-python3}                       # needs Pillow, for crop_figs.py
P=hardware/cad/Print S=hardware/cad/stl O=docs/merge1/figs R=docs/merge1/render_stl.py
r() { "$B" -b -P "$R" -- "$O" "$@" 2>&1 | grep -E 'wrote|Error' || true; }
r iso FFC21A "$P/encoder_ring.stl" "$S/hall_bracket.stl"
r iso 3A7AC0 "$P/steering_cap_af13.0.stl" "$P/Part Studio 1 - holder1.stl" "$P/Part Studio 1 - holder2.stl"
r low 3A7AC0 "$P/steering_cap_af13.0.stl"
r iso A0A0A0 "$P/Part Studio 1 - cam-lidar-mount.stl" "$S/lidar_cap.stl"
"$PY" docs/merge1/crop_figs.py "$O"
