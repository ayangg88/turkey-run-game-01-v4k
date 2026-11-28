// Gobble Kart — Farmyard Grand Prix. Tuning for a 3-lap top-down race
// around the farm: the turkey in a wheelbarrow-kart against Farmer Bram's
// tractor and two farmhand carts, through the farmyard, the barn and the
// kitchen. First across the kitchen-window finish line escapes.
export const VIEW = { width: 1280, height: 720 };
export const SEED = 20261129;
export const LAPS = 3;
export const ROAD_WIDTH = 150;

export const KART = {
  accel: 340,
  brake: 620,
  reverseMax: 130,
  maxSpeed: 385,
  steer: 2.7,
  radius: 24,
  hearts: 3,
};

export const RIVAL = {
  farmerBase: 300,
  cleaverBase: 312,
  roasterBase: 296,
  rubberBand: 0.14,
};

export const SCORE = {
  corn: 50,
  feather: 100,
  pie: 150,
  winBonus: 1500,
  positionBonus: [500, 300, 150, 0],
};

export const STEP = 1 / 60;
export const BOOST_SECONDS = 1.2;
export const BOOST_SPEED = 190;

// The racing line: control points around the farm, smoothed into a loop.
export const TRACK_CONTROL = [
  { x: 250, y: 565 },
  { x: 640, y: 585 },
  { x: 1030, y: 565 },
  { x: 1145, y: 430 },
  { x: 1145, y: 265 },
  { x: 1030, y: 145 },
  { x: 640, y: 125 },
  { x: 310, y: 145 },
  { x: 185, y: 230 },
  { x: 145, y: 425 },
];
