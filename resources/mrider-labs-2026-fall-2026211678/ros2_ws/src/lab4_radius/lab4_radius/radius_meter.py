import math

import rclpy
from geometry_msgs.msg import Twist
from nav_msgs.msg import Odometry
from rclpy.node import Node


def fit_circle(pts):
    """Least-squares circle fit. Returns radius."""
    return fit_circle_center(pts)[2]


def fit_circle_center(pts):
    """Least-squares circle fit. Returns (centre x, centre y, radius)."""
    n = len(pts)
    mx = sum(p[0] for p in pts) / n
    my = sum(p[1] for p in pts) / n
    u = [(p[0] - mx, p[1] - my) for p in pts]

    Suu = sum(a * a for a, b in u)
    Svv = sum(b * b for a, b in u)
    Suv = sum(a * b for a, b in u)
    Suuu = sum(a ** 3 for a, b in u)
    Svvv = sum(b ** 3 for a, b in u)
    Suvv = sum(a * b * b for a, b in u)
    Svuu = sum(b * a * a for a, b in u)

    d = 2 * (Suu * Svv - Suv * Suv)
    if abs(d) < 1e-12:
        inf = float('inf')             # straight line, infinite radius
        return inf, inf, inf

    uc = (Svv * (Suuu + Suvv) - Suv * (Svvv + Svuu)) / d
    vc = (Suu * (Svvv + Svuu) - Suv * (Suuu + Suvv)) / d
    return mx + uc, my + vc, math.sqrt(uc * uc + vc * vc + (Suu + Svv) / n)


class RadiusMeter(Node):
    """Command a constant (v, w) per case, fit a circle to odometry, print R."""

    def __init__(self):
        super().__init__('radius_meter')

        self.v = self.declare_parameter('v', 0.5).get_parameter_value().double_value
        self.omegas = list(self.declare_parameter(
            'omegas', [0.30, 1.00, 2.00]).get_parameter_value().double_array_value)
        # One lap at R_min and v = 0.5 takes ~19 s. 30 s minus the discarded
        # first third still leaves a full lap to fit.
        self.case_seconds = self.declare_parameter(
            'case_seconds', 30.0).get_parameter_value().double_value

        # Same input as Lab 2: twist_mux's highest-priority topic.
        self.pub = self.create_publisher(Twist, '/cmd_vel_joy', 10)
        self.create_subscription(
            Odometry, '/ackermann_steering_controller/odometry', self.on_odom, 10)

        self.case = 0
        self.pts = []
        # Set on the first tick: with use_sim_time, now() reads 0 until /clock arrives.
        self.case_start = None
        self.done = False

        # 10 Hz, well inside the controller's 0.5 s reference_timeout.
        self.timer = self.create_timer(0.1, self.tick)
        self.get_logger().info(
            f'radius_meter: v={self.v} omegas={self.omegas} {self.case_seconds} s each')

    def on_odom(self, msg):
        p = msg.pose.pose.position
        self.pts.append((p.x, p.y))

    def tick(self):
        if self.done:
            return
        if self.case_start is None:
            self.case_start = self.get_clock().now()
            self.pts = []                 # drop poses logged while parked
        w = self.omegas[self.case]
        elapsed = (self.get_clock().now() - self.case_start).nanoseconds / 1e9

        if elapsed < self.case_seconds:
            msg = Twist()
            msg.linear.x = self.v
            msg.angular.z = w
            self.pub.publish(msg)
            return

        self.get_logger().info(
            f'case w={w:.2f}: start t={self.case_start.nanoseconds / 1e9:.2f} s, '
            f'{len(self.pts)} odom samples in {elapsed:.1f} s')
        # Drop the first third: the steering is still slewing toward its angle.
        pts = self.pts[len(self.pts) // 3:]
        radius = fit_circle(pts)
        print(f'commanded w={w:.2f} rad/s -> v/w={self.v / w:5.2f} m   '
              f'MEASURED radius={radius:5.2f} m   ({len(pts)} samples)', flush=True)

        self.case += 1
        self.pts = []
        self.case_start = self.get_clock().now()
        if self.case == len(self.omegas):
            self.pub.publish(Twist())     # stop the car before leaving
            self.done = True


def main():
    rclpy.init()
    node = RadiusMeter()
    try:
        while rclpy.ok() and not node.done:
            rclpy.spin_once(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()
