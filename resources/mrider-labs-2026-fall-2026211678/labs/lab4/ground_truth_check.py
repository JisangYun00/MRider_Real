"""Q9: fit the same turn from odometry and from Gazebo's true pose.

Drives a constant (v, w), records both, drops the first third, and prints:
  - odometry radius at 100 / 10 / 1 Hz        (does sample rate matter?)
  - ground-truth radius                        (is odometry telling the truth?)
  - fitted centre in base_link's frame         (is it beside the rear axle?)

Run with the sim up:  python3 labs/lab4/ground_truth_check.py [w] [seconds]
"""
import math
import sys
import threading

import rclpy
from geometry_msgs.msg import Twist
from gz.msgs10.pose_v_pb2 import Pose_V
from gz.transport13 import Node as GzNode
# Resolves once ros2_ws/install/setup.bash is sourced.
from lab4_radius.radius_meter import fit_circle_center  # pyright: ignore[reportMissingImports]
from nav_msgs.msg import Odometry
from rclpy.node import Node
from rclpy.parameter import Parameter


def yaw(q):
    return math.atan2(2 * (q.w * q.z + q.x * q.y), 1 - 2 * (q.y * q.y + q.z * q.z))


def centre_in_base_link(samples, cx, cy):
    """Mean of the circle centre seen from the car: (forward, left)."""
    fwd = left = 0.0
    for x, y, th in samples:
        dx, dy = cx - x, cy - y
        fwd += math.cos(th) * dx + math.sin(th) * dy
        left += -math.sin(th) * dx + math.cos(th) * dy
    return fwd / len(samples), left / len(samples)


def report(label, samples):
    cx, cy, r = fit_circle_center([(x, y) for x, y, _ in samples])
    fwd, left = centre_in_base_link(samples, cx, cy)
    print(f'{label:24s} R={r:.3f} m  centre from base_link: forward={fwd:+.3f} m '
          f'left={left:+.3f} m  ({len(samples)} samples)')


def main():
    w = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
    seconds = float(sys.argv[2]) if len(sys.argv) > 2 else 30.0

    rclpy.init()
    node = Node('ground_truth_check', parameter_overrides=[Parameter('use_sim_time', value=True)])
    pub = node.create_publisher(Twist, '/cmd_vel_joy', 10)
    odom, truth = [], []
    recording = threading.Event()

    def on_odom(msg):
        if recording.is_set():
            p = msg.pose.pose
            odom.append((p.position.x, p.position.y, yaw(p.orientation)))

    def on_truth(msg):                              # gz-transport thread
        if recording.is_set():
            for p in msg.pose:
                if p.name == 'mitt':                # model frame == base_link
                    truth.append((p.position.x, p.position.y, yaw(p.orientation)))

    node.create_subscription(Odometry, '/ackermann_steering_controller/odometry', on_odom, 10)
    gz = GzNode()
    if not gz.subscribe(Pose_V, '/world/depot/pose/info', on_truth):
        sys.exit('could not subscribe to /world/depot/pose/info - is the sim up?')

    start = None
    while rclpy.ok():
        rclpy.spin_once(node, timeout_sec=0.05)
        now = node.get_clock().now().nanoseconds / 1e9
        if now == 0:                                # no /clock yet
            continue
        start = start or now
        if now - start >= seconds:
            break
        recording.set()
        cmd = Twist()
        cmd.linear.x, cmd.angular.z = 0.5, w
        pub.publish(cmd)
    recording.clear()
    gz.unsubscribe('/world/depot/pose/info')     # else its thread can abort at exit
    pub.publish(Twist())

    # Drop the first third: the steering is still slewing toward its angle.
    odom, truth = odom[len(odom) // 3:], truth[len(truth) // 3:]
    print(f'commanded v=0.50 w={w:.2f} for {seconds:.0f} s (sim time)')
    report('odometry 100 Hz', odom)
    report('odometry  10 Hz', odom[::10])
    report('odometry   1 Hz', odom[::100])
    report('ground truth (Gazebo)', truth)
    node.destroy_node()
    rclpy.shutdown()


if __name__ == '__main__':
    main()
