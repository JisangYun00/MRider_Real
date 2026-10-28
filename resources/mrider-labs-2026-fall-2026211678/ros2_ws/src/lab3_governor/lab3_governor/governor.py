import rclpy
from geometry_msgs.msg import Twist
from rclpy.node import Node
from std_srvs.srv import SetBool
from rclpy.qos import QoSProfile, ReliabilityPolicy



class Governor(Node):
    """Clamp incoming velocity commands to a configurable limit."""

    def __init__(self):
        super().__init__('governor')

        self.declare_parameter('max_speed', 0.5)      # m/s
        self.declare_parameter('max_yaw_rate', 1.0)   # rad/s

        qos = QoSProfile(depth=10, reliability=ReliabilityPolicy.BEST_EFFORT)
        self.pub = self.create_publisher(Twist, '/cmd_vel_joy', qos)
        # self.pub = self.create_publisher(Twist, '/cmd_vel_joy', 10)
        self.create_subscription(Twist, '/cmd_vel_raw', self.on_cmd, 10)

        self.enabled = True
        self.create_service(SetBool, '~/enable', self.on_enable)

        self.get_logger().info(
            f'governor up: max_speed={self.max_speed:.2f} m/s')

    @property
    def max_speed(self):
        return self.get_parameter('max_speed').value

    @property
    def max_yaw_rate(self):
        return self.get_parameter('max_yaw_rate').value

    def on_cmd(self, msg):
        if not self.enabled:
            self.pub.publish(msg)
            return

        out = Twist()
        out.linear.x = max(-self.max_speed, min(self.max_speed, msg.linear.x))
        out.angular.z = max(-self.max_yaw_rate, min(self.max_yaw_rate, msg.angular.z))

        if out.linear.x != msg.linear.x:
            self.get_logger().warn(
                f'clamped {msg.linear.x:.2f} -> {out.linear.x:.2f} m/s',
                throttle_duration_sec=2.0)

        self.pub.publish(out)

    def on_enable(self, request, response):
        self.enabled = request.data
        response.success = True
        response.message = f'governor {"enabled" if request.data else "DISABLED"}'
        self.get_logger().warn(response.message)
        return response


def main():
    rclpy.init()
    node = Governor()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()
