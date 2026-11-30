// MRider-Real — magnet ring with OPEN-TOP magnet slots (our change on top of upstream's carrier)
// ==============================================================================================
// Upstream drive_encoder_carrier.scad cuts each Ø5 x 2 magnet pocket as a HORIZONTAL hole in a ring
// printed flat. Its top bridges and sags ("will come out slightly flattened" — upstream's own note), and
// on our printer the magnets do not go in at Ø4.9 nor at Ø5.1 (2026-11-27, -29). The hole cannot simply
// grow: the ring is 6.0 wide and the pocket is centred in it, so Ø5.1 already leaves 0.45 of PETG above
// and below, and Ø6.2 would break out of both faces.
//
// So each pocket becomes a slot open to the TOP face: vertical walls (print true, no bridge), a flat floor
// FLOOR above the bed, the magnet dropped in from above and held by one drop of thin CA (as upstream).
// The ring width, bore, grub screws, index groove and magnet positions are untouched — this file only
// subtracts from upstream's own STL, so upstream stays unedited (build.sh rule).
//
//   Build:  hardware/cad/build.sh   (or openscad -o stl/encoder_ring_slot.stl encoder_ring_slot.scad)
//   Coupon: -D 'PART="coupon"' — a 50° piece of the real ring with three slots SLOT_W - STEP, SLOT_W, SLOT_W + STEP.
//           Print it, try a magnet in each, then set SLOT_W to the one that takes it snugly by hand.
//
// Geometry read off stl/encoder_ring.stl (2026-11-30): centred on the origin, z 0..6, OD 78.02,
// magnet 0 on +X then every 20°, pocket Ø5.1 at z 0.45..5.55, 2.0 deep, index groove at 0° on the top face.

/* [What to build] */
PART    = "ring";      // [ring, coupon]

/* [Slot] */
SLOT_W  = 5.4;         // tangential width, mm. Magnet Ø5.0; this printer prints holes ~0.3 small (cap 13.6 -> 13.3)
STEP    = 0.2;         // coupon: width step between its three slots
FLOOR   = 0.6;         // slot floor above the bed, mm = 3 layers at 0.2. Magnet centre lands at 3.1 (ring centre 3.0)
DEPTH   = 2.0;         // radial depth from the OD = magnet thickness, so the face sits flush (upstream MAG_T)

/* [From the upstream ring — do not change unless the STL changes] */
BASE    = "stl/encoder_ring.stl";
OD      = 78.02;
H       = 6.0;
N_MAG   = 18;

EPS = 0.01;

assert(SLOT_W - STEP > 5.0, "narrowest coupon slot is not wider than the Ø5.0 magnet");
assert(FLOOR + 5.0 <= H + 0.5, "floor so high the magnet stands more than 0.5 proud of the top face");

module slot(w) {     // magnet 0 position, opening upward and outward
    translate([OD/2 - DEPTH, -w/2, FLOOR]) cube([DEPTH + 1, w, H - FLOOR + 1]);
}

if (PART == "coupon") {
    // magnets 3, 4, 5 (60°, 80°, 100°) -> narrow, nominal, wide. The 55°..105° wedge holds no grub
    // screw (upstream puts them at 10°, 130°, 250°) and no index groove (0°).
    intersection() {
        difference() {
            import(BASE, convexity = 10);
            for (k = [0 : 2]) rotate([0, 0, 60 + k * 20]) slot(SLOT_W + (k - 1) * STEP);
        }
        rotate([0, 0, 55]) linear_extrude(H + 1) polygon([[0, 0], [60, 0], [60 * cos(50), 60 * sin(50)]]);
    }
} else {
    difference() {
        import(BASE, convexity = 10);
        for (i = [0 : N_MAG - 1]) rotate([0, 0, i * 360 / N_MAG]) slot(SLOT_W);
    }
}
