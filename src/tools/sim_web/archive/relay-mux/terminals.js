// Where each diagram pin really is on its 3D part, so the 3D wiring view lands every wire on the
// screw, blade, pigtail or header it goes to. Coordinates are in the part builder's own frame
// (parts.js, metres, before the bench scales the part): [x, y, z, direction the wire leaves, end].
// end = what is on the wire's end there (drawn by main.js):
//   ring  M4 ring lug under a screw        spade  .250 / F2 blade receptacle   fork  fork lug (E-stop)
//   butt  butt splice onto a socket pigtail ferrule  bare end into a clamp     servo  3-pin servo plug
//   pin   single header socket             microfit  Micro-Fit 3.0 housing     usb  USB plug
//   solder  heat-shrunk joint on a lead    lead  the part's own lead, nothing added
//   term2  screw terminal on a perfboard (the relay driver board's terminals)
// Pins left out here fall back to a stub on the part's side.
const UP = [0, 0, 1], DN = [0, 0, -1], PX = [1, 0, 0], NX = [-1, 0, 0], PY = [0, 1, 0], NY = [0, -1, 0];

// Teensy 4.1, USB at +X. k = header position counted from the USB end.
const tx = (k) => 0.00254 * (23 - k - 11.5);
const TEENSY_A = ['GND', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '3V3b'];   // y = +7.62 mm
const TEENSY_B = ['VIN', 'GNDb', '3V3', '23', '22', '21', '20', '19', '18', '17', '16', '15', '14', '13'];   // y = -7.62 mm
const teensy = { USB: [0.031, 0, 0.0022, PX, 'usb'] };
TEENSY_A.forEach((p, k) => { teensy[p] = [tx(k), 0.00762, 0.001, UP, 'pin']; });
TEENSY_B.forEach((p, k) => { teensy[p] = [tx(k), -0.00762, 0.001, UP, 'pin']; });

// A 5-pin relay's pigtails hang under the socket in this order; the 4-pin contactor has no 87a.
const relay = (pins) => Object.fromEntries(pins.map((p, i) => [p, [(i - (pins.length - 1) / 2) * 0.005, 0.012, -0.051, DN, 'butt']]));
const K5 = relay(['30', '87', '87a', '85', '86']);

// JOTB 4-pole strip: pole 1 (left end) = +, pole 4 (right end) = −; upper screws (+Y) take the incoming wires.
const strip = { '+i': [-0.0165, 0.0065, 0.009, UP, 'ring'], '-i': [0.0165, 0.0065, 0.009, UP, 'ring'], '+o': [-0.0165, -0.0065, 0.009, UP, 'ring'], '-o': [0.0165, -0.0065, 0.009, UP, 'ring'] };

// MDDS30 6-way clamp on the +X edge, wires enter from +X. Order along Y: MLB MLA VB− VB+ MRA MRB.
const mddsY = (i) => (i - 2.5) * 0.0105;
const mdds30 = { RC1: [-0.0455, 0.03, -0.008, NX, 'servo'], RC2: [-0.0455, 0.02, -0.008, NX, 'servo'] };
['MLB', 'MLA', 'VB-', 'VB+', 'MRA', 'MRB'].forEach((p, i) => { mdds30[p] = [0.0483, mddsY(i), -0.007, PX, 'ferrule']; });

// Relay driver board (perf 80 x 50, stands on edge in the box): PWR and TEENSY blocks at the left,
// K1–K4 blocks along the top, each 86 above 85 — the photo guide's location D.
const relayBoard = { V12: [-0.033, 0.018, 0.001, UP, 'term2'], S: [-0.033, 0.011, 0.001, UP, 'term2'], G: [-0.033, -0.011, 0.001, UP, 'term2'], SNS: [-0.033, -0.018, 0.001, UP, 'term2'] };
for (let n = 1; n <= 4; n++) { const x = -0.014 + (n - 1) * 0.016; relayBoard[`k${n}p`] = [x, 0.02, 0.001, UP, 'term2']; relayBoard[`k${n}n`] = [x, 0.013, 0.001, UP, 'term2']; }

// Pololu #2806: master header SEL M4 M3 M2 M1, OUT4..OUT1, slave S4..S1; a plug covers all three rows.
const col = (x0, i, n) => x0 + (i - (n - 1) / 2) * 0.00254;
const pololu = {};
['SEL', 'M4', 'M3', 'M2', 'M1'].forEach((p, i) => { pololu[p] = [col(-0.0045, i, 5), 0.0065, 0.0025, UP, 'servo']; });
['OUT4', 'OUT3', 'OUT2', 'OUT1'].forEach((p, i) => { pololu[p] = [col(0.008, i, 4), 0.0065, 0.0025, UP, 'servo']; });
['S4', 'S3', 'S2', 'S1'].forEach((p, i) => { pololu[p] = [col(0.002, i, 4), -0.0072, 0.0025, UP, 'servo']; });

// FS-iA6B 7-column header: CH1 … CH6, then the i-BUS servo column and B/VCC.
const rx = {};
[['CH1', 0], ['CH2', 1], ['CH5', 4], ['IBUS', 5], ['5V', 6]].forEach(([p, i]) => { rx[p] = [col(0.016, i, 7), 0, 0.0055, UP, 'servo']; });

const ubec = (out) => ({ in: [-0.0235, 0.005, 0, NX, 'solder'], gnd: [-0.0235, -0.005, 0, NX, 'solder'], out: [0.0235, 0, 0, PX, out] });
// Motor can end of a gearbox (RS-3x0 along +X): the vehicle's plug sits on its two leads.
const can = (end) => ({ A: [0.0735, -0.006, 0.02, PX, end], B: [0.0735, 0.006, 0.02, PX, end] });

export const TERM = {
  teensy, mdds30, relay_board: relayBoard, pololu, rx,
  K1: K5, K2: K5, K3: K5, K4: K5, KC: relay(['30', '87', '85', '86']),
  tb: strip, ltb: strip,
  trac_batt: { '+': [0.015, 0.02, 0.06, UP, 'spade'], '-': [-0.015, 0.02, 0.06, UP, 'spade'] },
  lifepo4: { '+': [0.06, 0, 0.051, UP, 'spade'], '-': [-0.06, 0, 0.051, UP, 'spade'] },
  estop: { n1i: [-0.0105, 0.008, -0.034, NX, 'fork'], n1o: [0.0105, 0.008, -0.034, PX, 'fork'], n2i: [-0.0105, -0.008, -0.034, NX, 'fork'], n2o: [0.0105, -0.008, -0.034, PX, 'fork'] },
  ubecA: ubec('lead'), ubecB: ubec('lead'),
  // The stock ECU: the vehicle's battery plug, the 2-cavity Micro-Fit steering socket on top, the two drive blades.
  stock_ecu: { 'P+': [-0.04, 0.045, 0, NX, 'spade'], 'P-': [-0.04, 0.033, 0, NX, 'spade'], sA: [0.02, -0.0315, 0.02, UP, 'microfit'], sB: [0.02, -0.0285, 0.02, UP, 'microfit'], dA: [-0.01, 0.03, 0.02, UP, 'spade'], dB: [-0.01, 0.042, 0.02, UP, 'spade'] },
  steer_motor: can('microfit'), drive_motor: can('spade'),
  hall: { A: [-0.004, -0.006, 0.004, NY, 'solder'], Bo: [0.004, -0.006, 0.004, NY, 'solder'], VCC: [0, -0.006, 0.004, NY, 'solder'] },
  as5600: { SDA: [-0.006, 0.0115, 0.009, PY, 'pin'], SCL: [-0.002, 0.0115, 0.009, PY, 'pin'], VCC: [0.006, 0.0115, 0.009, PY, 'pin'] },
  imu: { SDA: [-0.006, -0.009, 0.001, NY, 'pin'], SCL: [-0.002, -0.009, 0.001, NY, 'pin'], INT: [0.002, -0.009, 0.001, NY, 'pin'], VIN: [0.006, -0.009, 0.001, NY, 'pin'] },
  laptop: { U1: [0, -0.165, 0, NY, 'usb'], U2: [-0.05, 0.165, 0, PY, 'usb'], U3: [0, 0.165, 0, PY, 'usb'], U4: [0.05, 0.165, 0, PY, 'usb'] },
  lidar: { USB: [0, -0.038, -0.02, NY, 'usb'] },
  camera: { USB: [-0.014, 0, 0, NX, 'usb'] },
  f710: { USB: [0.015, 0, 0, PX, 'usb'] },
};
