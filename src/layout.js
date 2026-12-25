/* ------------------------------------------------------------------ *
 *  VASAI FORT — site layout
 *  Coordinates in metres. x = east, z = south, y = up.
 *  The fort precinct is an irregular 11-sided enceinte on a headland,
 *  with the creek/marsh on three sides and the old town to the east.
 * ------------------------------------------------------------------ */

export const WATER_Y = 0;
export const GROUND_Y = 2.6;
export const WALL_HEIGHT = 10.4;
export const WALL_THICK = 2.7;

/** 11 bastion corners, counter-clockwise */
export const FORT_POLYGON = [
  [-330, -205],
  [-195, -262],
  [-25, -256],
  [140, -228],
  [295, -158],
  [330, 10],
  [250, 185],
  [85, 248],
  [-85, 232],
  [-235, 175],
  [-345, 35],
];

export const BASTION_NAMES = [
  'São Sebastião',       // breached 1739
  'São Pedro',
  'São Paulo',
  'N. S. dos Remédios',
  'Reis Magos',
  'São Tiago',
  'São Gonçalo',
  'Madre de Deus',
  'Elefante',
  'São João',            // sea gate
  'S. Sebastião Cavaleiro',
];

/** gates sit at the midpoint of these polygon edges */
export const LAND_GATE = { edge: 4, x: 312.5, z: -74, angle: Math.atan2(168, 35) };
export const SEA_GATE = { edge: 9, x: -290, z: 105, angle: Math.atan2(-140, -110) };

/** roads: polylines of [x, z] */
export const ROADS = {
  main: [
    [318, -74], [292, -48], [216, -16], [132, -24], [46, -6],
    [-54, -28], [-164, -10], [-244, 42], [-292, 104],
  ],
  north: [[-14, -248], [-6, -178], [12, -118], [30, -58], [46, -6]],
  south: [[46, -6], [30, 62], [8, 132], [-24, 200], [-58, 238]],
  village: [[322, -74], [356, -58], [402, -36], [452, -18], [498, -6]],
  toStJoseph: [[-164, -10], [-152, -56], [-146, -96], [-140, -134]],
  toJesuit: [[132, -24], [112, -64], [98, -92], [92, -108]],
  toFranciscan: [[-54, -28], [-20, 40], [40, 76], [104, 82], [150, 80]],
  toTrungareshwar: [[498, -6], [482, 0], [468, 8], [456, 14], [448, 17]],
  toVajreshwari: [[-24, 200], [-46, 194], [-68, 187], [-88, 181], [-102, 178], [-114, 176], [-124, 176]],
  toRoro: [[-58, 238], [-22, 268], [8, 298], [30, 330], [46, 356], [54, 378], [58, 390]],
};

/** landmarks: position, a good viewing spot, blurb */
export const LANDMARKS = [
  {
    id: 'land-gate',
    name: 'Porta do Campo',
    sub: 'Land Gate',
    view: { x: 392, z: -78, h: 1.7, yaw: 1.62, pitch: 0.04 },
    blurb: 'The double land gate — outer and inner portals in a bottleneck passage.',
  },
  {
    id: 'sea-gate',
    name: 'Porta do Mar',
    sub: 'Sea Gate',
    view: { x: -262, z: 84, h: 1.7, yaw: 2.21, pitch: 0.03 },
    blurb: 'The water gate in São João’s bastion, facing the creek and the old anchorage.',
  },
  {
    id: 'st-joseph',
    name: 'Igreja de São José',
    sub: "St Joseph's Church · 1546–1601",
    view: { x: -108, z: -150, h: 1.7, yaw: 2.32, pitch: 0.2 },
    blurb: "The tallest ruin in the fort: nave walls, barrel-vaulted chancel and the bell tower.",
  },
  {
    id: 'jesuit',
    name: 'Igreja do Bom Jesus',
    sub: 'Jesuit Church',
    view: { x: 92, z: -66, h: 1.7, yaw: 0.03, pitch: 0.16 },
    blurb: 'Restored facade with a pediment, arched portal and flanking pilasters.',
  },
  {
    id: 'franciscan',
    name: 'Igreja de Santo António',
    sub: 'Franciscan Church · 1557',
    view: { x: 122, z: 104, h: 1.7, yaw: -1.18, pitch: 0.1 },
    blurb: 'A roofless nave and cloister, its floor lined with Portuguese tombstones.',
  },
  {
    id: 'misericordia',
    name: 'Misericórdia',
    sub: 'Chapel ruins',
    view: { x: -276, z: -50, h: 1.7, yaw: 1.15, pitch: 0.08 },
    blurb: 'The 16th-century charity chapel built against the western rampart.',
  },
  {
    id: 'citadel',
    name: 'Cidadela',
    sub: 'Citadel & keep',
    view: { x: -208, z: -156, h: 1.7, yaw: 0.86, pitch: 0.1 },
    blurb: 'The captain’s fortified enclosure with cisterns, stores and the old keep.',
  },
  {
    id: 'trungareshwar',
    name: 'Trungareshwar Mandir',
    sub: 'Shiva hill shrine',
    view: { x: 443, z: 8, h: 1.7, yaw: -2.18, pitch: 0.22 },
    blurb: 'A Shiva shrine on the wooded hill east of the fort, with its Ram Kund tank and hill steps.',
  },
  {
    id: 'vajreshwari',
    name: 'Vajreshwari Devi Mandir',
    sub: 'Chimaji Appa · 1739',
    view: { x: -124, z: 176, h: 1.7, yaw: -1.57, pitch: 0.08 },
    blurb: 'The temple raised inside the fort after the 1739 conquest: a fort-like enclosure, ' +
      'Nagarkhana gate, the Devi\u2019s saffron murti with her tiger, and a Nageshwar Shivling shrine beside the tank.',
  },
  {
    id: 'temple',
    name: 'Vasai Village Temple',
    sub: 'Devanagari · Devi & Shiva',
    view: { x: 438, z: -26, h: 1.7, yaw: -0.69, pitch: 0.1 },
    blurb: 'A Konkan-style temple with a tiered shikhara, a Devi sanctum and a Nageshwar Shivling shrine.',
  },
  {
    id: 'roro',
    name: 'Vasai RoRo Terminal',
    sub: 'Killa Bandar · Bhayandar ferry',
    view: { x: 58, z: 388, h: 1.7, yaw: 3.1416, pitch: -0.03 },
    blurb: 'The roll-on roll-off jetty below the fort: ticket office, vehicle lanes, slipway, ' +
      'floating pontoon and the creek ferry that crosses to Bhayandar in about twenty minutes.',
  },
  {
    id: 'rampart',
    name: 'Rampart Walk',
    sub: 'São Sebastião bastion',
    view: { x: -343, z: 8, h: 15.1, yaw: 1.06, pitch: -0.12, absolute: true },
    blurb: 'The gun platform where the Marathas broke through in 1739.',
  },
  {
    id: 'waterfront',
    name: 'Creek Waterfront',
    sub: 'Anchorage & mangroves',
    view: { x: -430, z: 120, h: 2.2, yaw: 1.25, pitch: 0.0 },
    blurb: 'Tidal flats, mangroves and the fishing boats of Vasai Koliwada.',
  },
  {
    id: 'town',
    name: 'Portuguese Town',
    sub: 'Ruined streets',
    view: { x: 45, z: 128, h: 1.7, yaw: -1.1, pitch: 0.06 },
    blurb: 'Grid of roofless houses, lanes and wells inside the enceinte.',
  },
];

export const SPAWN = { x: 396, z: -78, yaw: 1.62, pitch: 0.02 };

/* ------------------------------ helpers ---------------------------- */

export function isInsideFort(x, z, margin = 0) {
  let inside = false;
  const p = FORT_POLYGON;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i];
    const [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  if (!inside) return false;
  if (!margin) return true;
  // rough margin test: distance to boundary
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    if (distToSegment(x, z, a[0], a[1], b[0], b[1]) < margin) return true;
  }
  return true;
}

export function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  let t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
