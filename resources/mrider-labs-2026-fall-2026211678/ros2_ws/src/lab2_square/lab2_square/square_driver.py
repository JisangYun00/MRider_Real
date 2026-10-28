import math

import rclpy
from geometry_msgs.msg import Twist
from nav_msgs.msg import Odometry
from rclpy.node import Node


class SquareDriver(Node):
    """Drive a square by alternating straight legs and turns, open loop."""

    def __init__(self):
        super().__init__('square_driver')

        # cmd_vel_joy is twist_mux's highest-priority input (priority 100).
        # Publishing here is exactly what the joystick does.
        self.pub = self.create_publisher(Twist, '/cmd_vel_joy', 10)

        self.speed = 0.5          # m/s
        self.turn_rate = 0.18      # rad/s
        self.leg_seconds = 4.0
        self.turn_seconds = math.pi / 2 / self.turn_rate

        self.phase = 'straight'
        self.phase_start = self.get_clock().now()

        self.start_pose = None
        # Added: latest drift from the 100 Hz odometry, and a turn counter, so
        # the drift can be logged at the exact moment each square closes.
        self.drift = 0.0
        self.turns = 0
        self.create_subscription(Odometry, '/ackermann_steering_controller/odometry', self.on_odom, 10)

        # 10 Hz. The controller drops to zero after 0.5 s without a command
        # (reference_timeout), so anything slower than 2 Hz stutters. See Part 5.
        self.timer = self.create_timer(0.1, self.tick)
        self.get_logger().info('square_driver started')

    def tick(self):
        elapsed = (self.get_clock().now() - self.phase_start).nanoseconds / 1e9
        msg = Twist()

        if self.phase == 'straight':
            msg.linear.x = self.speed
            if elapsed >= self.leg_seconds:
                self.phase, self.phase_start = 'turn', self.get_clock().now()
        else:
            msg.linear.x = self.speed * 0.6   # a car cannot turn while stopped
            msg.angular.z = self.turn_rate
            if elapsed >= self.turn_seconds:
                self.phase, self.phase_start = 'straight', self.get_clock().now()
                # Added: every 4th turn closes a square; log the drift right now
                # instead of relying on the 1 s throttled log below.
                self.turns += 1
                if self.turns % 4 == 0:
                    self.get_logger().info(
                        f'square {self.turns // 4} done  drift={self.drift:.3f} m')

        self.pub.publish(msg)

    def on_odom(self, msg):
        p = msg.pose.pose.position
        if self.start_pose is None:
            self.start_pose = (p.x, p.y)
        dx = p.x - self.start_pose[0]
        dy = p.y - self.start_pose[1]
        self.drift = math.hypot(dx, dy)   # Added: kept for the per-square log
        self.get_logger().info(
            f'{self.phase:8s}  x={p.x:+.2f} y={p.y:+.2f}  '
            f'drift from start={math.hypot(dx, dy):.2f} m',
            throttle_duration_sec=1.0)



def main():
    rclpy.init()
    node = SquareDriver()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()
