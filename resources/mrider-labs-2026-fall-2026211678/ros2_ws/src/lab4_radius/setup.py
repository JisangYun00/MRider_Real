from setuptools import find_packages, setup

package_name = 'lab4_radius'

setup(
    name=package_name,
    version='0.0.0',
    packages=find_packages(exclude=['test']),
    data_files=[
        ('share/ament_index/resource_index/packages',
            ['resource/' + package_name]),
        ('share/' + package_name, ['package.xml']),
    ],
    install_requires=['setuptools'],
    zip_safe=True,
    maintainer='jisang',
    maintainer_email='journeyofbabo@gmail.com',
    description='Lab 4: measure the turning radius by fitting a circle to odometry',
    license='Apache-2.0',
    extras_require={
        'test': [
            'pytest',
        ],
    },
    entry_points={
        'console_scripts': [
            'radius_meter = lab4_radius.radius_meter:main'
        ],
    },
)
