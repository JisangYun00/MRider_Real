#!/usr/bin/env bash
# Part 5: one mapping run from a fresh sim. Drives Lab 2's square driver, then
# saves the SLAM map as labs/lab5/evidence/<name>.{pgm,yaml}.
#
#   bash labs/lab5/map_run.sh map_good            # URDF as committed
#   bash labs/lab5/map_run.sh map_mismatch shift  # Gazebo LiDAR in place, TF says +5 cm
#   SHIFT=0.20 bash labs/lab5/map_run.sh map_mismatch_20cm shift
#
# "shift" is the real-vehicle failure: the sensor is where it is, but the number
# written down for it is wrong. Only robot_state_publisher gets the shifted URDF.
here=$(cd "$(dirname "$0")" && pwd)
ws=$here/../../ros2_ws
# Before set -u: ROS's setup.bash reads variables it never defines.
source "$ws/setup_env.sh" >/dev/null 2>&1
set -eu
name=$1
mode=${2:-}
drive_s=${DRIVE_S:-110}

cleanup() {
    pkill -INT -f "ros2 launch mitt_" || true
    sleep 6
    pkill -f "gz sim|ekf_node|slam_toolbox|robot_state_publisher|parameter_bridge|square_driver" || true
}
trap cleanup EXIT
cleanup

ros2 launch mitt_bringup sim.launch.py > "/tmp/${name}_sim.log" 2>&1 &
until ros2 control list_controllers 2>/dev/null | grep -q "ackermann.*active"; do sleep 2; done

if [ "$mode" = shift ]; then
    urdf=$(xacro "$ws/src/mitt_description/urdf/mitt.urdf.xacro" \
        | python3 "$here/shift_laser.py" "${SHIFT:-0.05}")
    ros2 param set /robot_state_publisher robot_description "$urdf" >/dev/null
fi

ros2 launch mitt_navigation slam.launch.py > "/tmp/${name}_slam.log" 2>&1 &
until ros2 node list 2>/dev/null | grep -q slam_toolbox; do sleep 2; done
sleep 5
ros2 run tf2_ros tf2_echo base_link laser_link --ros-args -p use_sim_time:=true 2>&1 \
    | grep -m1 Translation | sed "s/^/$name base_link->laser_link /"

timeout "$drive_s" ros2 run lab2_square square_driver --ros-args -p use_sim_time:=true \
    > "/tmp/${name}_drive.log" 2>&1 || true
ros2 topic pub --once /cmd_vel_joy geometry_msgs/msg/Twist "{}" >/dev/null
sleep 3
ros2 run nav2_map_server map_saver_cli -f "$here/evidence/$name" \
    --ros-args -p use_sim_time:=true > "/tmp/${name}_save.log" 2>&1
python3 "$here/pgm2png.py" "$here/evidence/$name.pgm" "$here/evidence/$name.png"
echo "$name saved"
