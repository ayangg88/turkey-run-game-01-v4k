// Gobble Kart simulation: a 3-lap top-down race around the farm.
// The whole track fits on screen; the turkey must beat Farmer Bram's
// tractor to the kitchen-window finish line. Knives, ovens, pumpkins,
// mud and hay bales try to stop the turkey first.
import { KART, RIVAL, LAPS, ROAD_WIDTH, SEED, TRACK_CONTROL, SCORE, BOOST_SECONDS, BOOST_SPEED } from './config.js';
import { mulberry32, range } from './random.js';

function catmullRom(points, samplesPerSegment) {
  const out = [];
  const n = points.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let j = 0; j < samplesPerSegment; j += 1) {
      const t = j / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  return out;
}

export function buildTrack() {
  const pts = catmullRom(TRACK_CONTROL, 24);
  let total = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    a.dist = total;
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return { pts, total };
}

export function trackAt(track, dist) {
  const wrapped = ((dist % track.total) + track.total) % track.total;
  let lo = 0;
  let hi = track.pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (track.pts[mid].dist <= wrapped) lo = mid;
    else hi = mid - 1;
  }
  const a = track.pts[lo];
  const b = track.pts[(lo + 1) % track.pts.length];
  const seg = (b.dist - a.dist + track.total) % track.total || 1;
  const t = Math.min(1, (wrapped - a.dist) / seg);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    angle: a.angle,
    index: lo,
  };
}

function nearestSample(track, x, y, hint) {
  let best = hint || 0;
  let bestD = Infinity;
  const n = track.pts.length;
  for (let k = -30; k <= 30; k += 1) {
    const i = (((hint || 0) + k) % n + n) % n;
    const p = track.pts[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD), sample: track.pts[best] };
}

export function zoneAt(track, dist) {
  const f = (((dist % track.total) + track.total) % track.total) / track.total;
  if (f < 0.28 || f >= 0.86) return 'Farmyard';
  if (f < 0.58) return 'Barn';
  return 'Kitchen';
}

function makeKart(name, kind, color, accent) {
  return {
    name, kind, color, accent,
    x: 0, y: 0, angle: 0, speed: 0,
    trackDist: 0, lap: 0, hint: 0,
    finished: false, finishTime: 0,
    hearts: KART.hearts, shield: false, boostCharges: 0, boostTime: 0,
    spin: 0, slowUntil: 0, catchCooldown: 0, invuln: 0, mud: false,
    prevRank: 0,
  };
}

export function createWorld(seed) {
  const rand = mulberry32(seed || SEED);
  const track = buildTrack();
  const karts = [
    makeKart('Tom the Turkey', 'player', '#c96a1e', '#ffe08a'),
    makeKart('Farmer Bram', 'farmer', '#3f6b2a', '#d8c27a'),
    makeKart('Cleaver', 'rival', '#5b6b7a', '#e8e8e8'),
    makeKart('Roaster', 'rival', '#7a2e2e', '#ffb347'),
  ];
  const bales = [];
  const baleSpots = [0.1, 0.16, 0.24, 0.38, 0.47, 0.55, 0.66, 0.74, 0.82, 0.93];
  for (let i = 0; i < baleSpots.length; i += 1) {
    const f = baleSpots[i];
    const at = trackAt(track, f * track.total);
    const side = rand() > 0.5 ? 1 : -1;
    // Most bales hug the road edge so the racing line stays open; two
    // sit near the centre as obstacles the driver must steer around.
    const lat = (i === 3 || i === 7) ? side * range(rand, 26, 34) : side * range(rand, 52, 66);
    const nx = Math.cos(at.angle + Math.PI / 2);
    const ny = Math.sin(at.angle + Math.PI / 2);
    bales.push({ x: at.x + nx * lat, y: at.y + ny * lat, r: 22 });
  }
  const muds = [];
  for (const f of [0.12, 0.44, 0.7, 0.9]) {
    const at = trackAt(track, f * track.total);
    muds.push({ x: at.x, y: at.y, r: 46, angle: at.angle });
  }
  const pumpkins = [];
  for (const f of [0.2, 0.5, 0.78]) {
    const at = trackAt(track, f * track.total);
    pumpkins.push({ crossDist: f * track.total, t: rand(), dir: rand() > 0.5 ? 1 : -1, speed: range(rand, 110, 150), at });
  }
  const knives = [
    { dist: 0.42 * track.total, phase: 0, len: 88 },
    { dist: 0.68 * track.total, phase: 1.6, len: 88 },
  ];
  const ovens = [
    { dist: 0.63 * track.total, phase: 0 },
    { dist: 0.8 * track.total, phase: 1.8 },
  ];
  const pickups = [];
  const pickupPlan = [
    ['corn', 0.05, 0], ['corn', 0.11, -30], ['feather', 0.19, 25], ['corn', 0.26, 0],
    ['pie', 0.33, -20], ['corn', 0.4, 20], ['corn', 0.48, 0], ['feather', 0.56, -25],
    ['corn', 0.62, 20], ['corn', 0.7, 0], ['pie', 0.76, -20], ['corn', 0.84, 25],
    ['corn', 0.92, 0], ['feather', 0.97, -20],
  ];
  for (const [kind, f, lat] of pickupPlan) {
    const at = trackAt(track, f * track.total);
    const nx = Math.cos(at.angle + Math.PI / 2);
    const ny = Math.sin(at.angle + Math.PI / 2);
    pickups.push({ kind, x: at.x + nx * lat, y: at.y + ny * lat, dist: f * track.total, taken: false, respawn: 0 });
  }
  const world = {
    rand, track, karts, bales, muds, pumpkins, knives, ovens, pickups,
    time: 0, raceTime: 0, countdown: 0, state: 'title', won: false, caughtBy: null,
    score: 0, message: '', shake: 0, finishOrder: [], lapFlash: 0,
  };
  placeKartsAtStart(world);
  return world;
}

export function placeKartsAtStart(world) {
  const order = [0, 1, 2, 3];
  // Staggered grid: the turkey starts ahead, the farmer chases from
  // behind — the race is a chase, not a scrum at the line.
  const grid = [
    { back: 20, side: -34 },
    { back: -80, side: 34 },
    { back: -130, side: -34 },
    { back: -180, side: 34 },
  ];
  order.forEach((ki, i) => {
    const kart = world.karts[ki];
    const back = grid[i].back;
    const side = grid[i].side;
    const at = trackAt(world.track, back);
    const nx = Math.cos(at.angle + Math.PI / 2);
    const ny = Math.sin(at.angle + Math.PI / 2);
    kart.x = at.x + nx * side;
    kart.y = at.y + ny * side;
    kart.angle = at.angle;
    kart.speed = 0;
    kart.trackDist = back;
    kart.lap = 0;
    kart.hint = at.index;
    kart.finished = false;
    kart.hearts = KART.hearts;
    kart.shield = false;
    kart.boostCharges = 0;
    kart.boostTime = 0;
    kart.spin = 0;
    kart.slowUntil = 0;
    kart.catchCooldown = 0;
  });
}

export function startRace(world) {
  placeKartsAtStart(world);
  world.state = 'play';
  world.countdown = 3.2;
  world.raceTime = 0;
  world.score = 0;
  world.won = false;
  world.caughtBy = null;
  world.message = '';
  world.finishOrder = [];
  world.pickups.forEach((p) => { p.taken = false; p.respawn = 0; });
  world.pumpkins.forEach((p) => { p.t = 0.2; });
}

export function displayScore(world) {
  return (world.distanceScore || 0) + world.score;
}

export function rankOf(world, kart) {
  const progress = (k) => (k.finished ? 1e9 - k.finishTime : k.lap * world.track.total + k.trackDist);
  let rank = 1;
  for (const other of world.karts) {
    if (other !== kart && progress(other) > progress(kart)) rank += 1;
  }
  return rank;
}

function damagePlayer(world, amount, cause) {
  const player = world.karts[0];
  if (world.state !== 'play' || player.spin > 0 || player.invuln > 0) return;
  if (player.shield) {
    player.shield = false;
    player.speed *= 0.8;
    player.invuln = 1.5;
    world.message = 'Feather shield saved you!';
    return;
  }
  player.hearts -= amount;
  player.spin = 0.6;
  player.speed *= 0.35;
  player.invuln = 2.5;
  world.shake = 10;
  world.message = cause;
  if (player.hearts <= 0) {
    endRace(world, false, 'Farmer Bram');
  }
}

function endRace(world, won, caughtBy) {
  if (world.state !== 'play') return;
  world.state = 'over';
  world.won = won;
  world.caughtBy = caughtBy;
  const player = world.karts[0];
  const rank = rankOf(world, player);
  if (won) {
    world.score += SCORE.winBonus + SCORE.positionBonus[0];
    world.message = 'ESCAPED! First through the kitchen window!';
  } else {
    world.score += SCORE.positionBonus[Math.min(3, rank - 1)];
    world.message = caughtBy === 'Farmer Bram'
      ? 'CAUGHT! Farmer Bram serves you for dinner.'
      : 'CAUGHT! The farmer got you at the window.';
  }
}

function driveKart(world, kart, input, dt) {
  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += 2.5 * dt;
    kart.speed *= 1 - 2.2 * dt;
    kart.x += Math.cos(kart.angle) * kart.speed * dt;
    kart.y += Math.sin(kart.angle) * kart.speed * dt;
    return;
  }
  const maxSpeed = KART.maxSpeed * (kart.boostTime > 0 ? 1 + BOOST_SPEED / KART.maxSpeed : 1);
  if (input.up) kart.speed += KART.accel * dt;
  if (input.down) {
    if (kart.speed > 20) kart.speed -= KART.brake * dt;
    else kart.speed -= KART.accel * 0.5 * dt;
  }
  if (!input.up && !input.down) kart.speed -= kart.speed * 0.9 * dt;
  if (kart.speed > maxSpeed) kart.speed = Math.max(maxSpeed, kart.speed - 500 * dt);
  if (kart.speed < -KART.reverseMax) kart.speed = -KART.reverseMax;
  if (kart.mud) kart.speed *= 1 - 1.6 * dt;
  const steerFactor = Math.min(1, Math.abs(kart.speed) / 120);
  // Proportional steering: a small angle error turns the wheel a little,
  // a big one turns it all the way — no bang-bang weaving.
  const steer = Math.max(-1, Math.min(1, input.steer || 0));
  kart.angle += steer * KART.steer * steerFactor * Math.sign(kart.speed || 1) * dt;
  kart.x += Math.cos(kart.angle) * kart.speed * dt;
  kart.y += Math.sin(kart.angle) * kart.speed * dt;
}

function aiInput(world, kart, dt) {
  const look = 130 + Math.abs(kart.speed) * 0.22;
  const target = trackAt(world.track, kart.trackDist + look);
  let desired = Math.atan2(target.y - kart.y, target.x - kart.x);
  let diff = desired - kart.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const input = { up: true, down: false, steer: Math.max(-1, Math.min(1, diff * 1.8)), dash: false };
  // Brake for a sharp turn ahead.
  const ahead = trackAt(world.track, kart.trackDist + 320);
  let turn = ahead.angle - trackAt(world.track, kart.trackDist + 120).angle;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  if (Math.abs(turn) > 0.9 && Math.abs(kart.speed) > 240) input.up = false;
  return input;
}

export function autopilot(world, dt) {
  const player = world.karts[0];
  const look = 130 + Math.abs(player.speed) * 0.22;
  const target = trackAt(world.track, player.trackDist + look);
  let desired = Math.atan2(target.y - player.y, target.x - player.x);
  let diff = desired - player.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  // Dodge a bale straight ahead.
  let dodge = 0;
  for (const bale of world.bales) {
    const dx = bale.x - player.x;
    const dy = bale.y - player.y;
    const ahead = dx * Math.cos(player.angle) + dy * Math.sin(player.angle);
    const side = -dx * Math.sin(player.angle) + dy * Math.cos(player.angle);
    if (ahead > 20 && ahead < 130 && Math.abs(side) < 46) dodge = side > 0 ? -1 : 1;
  }
  if (dodge !== 0) diff += dodge * 0.55;
  // Dodge a pumpkin rolling across the road ahead.
  for (const p of world.pumpkins) {
    const dx = p.x - player.x;
    const dy = p.y - player.y;
    const ahead = dx * Math.cos(player.angle) + dy * Math.sin(player.angle);
    const side = -dx * Math.sin(player.angle) + dy * Math.cos(player.angle);
    if (ahead > 20 && ahead < 150 && Math.abs(side) < 52) diff += (side > 0 ? -1 : 1) * 0.5;
  }
  // Brake for an oven gate that is about to burst. (Carving knives are
  // only dangerous near the road edge — the blade tip never reaches the
  // centre line — so the kart drives through them on the centre line
  // instead of stopping and stalling in front of one.)
  let brake = false;
  const lapDist = player.trackDist % world.track.total;
  for (const oven of world.ovens) {
    let gap = oven.dist - lapDist;
    if (gap < 0) gap += world.track.total;
    if (gap > 0 && gap < 260 && (oven.state === 'warn' || oven.state === 'burst')) brake = true;
  }
  const input = {
    up: true, down: false,
    steer: Math.max(-1, Math.min(1, diff * 1.8)),
    dash: false,
  };
  const ahead = trackAt(world.track, player.trackDist + 340);
  let turn = ahead.angle - trackAt(world.track, player.trackDist + 130).angle;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  if (Math.abs(turn) > 0.9 && Math.abs(player.speed) > 250) input.up = false;
  // Brake for the oven, but never reverse into it: below 60 the kart
  // just coasts and waits for the fire to die.
  if (brake && Math.abs(player.speed) > 60) { input.up = false; input.down = true; }
  else if (brake) { input.up = false; }
  if (player.boostCharges > 0 && Math.abs(turn) < 0.3 && player.speed > 200) input.dash = true;
  return input;
}

function knifeTip(knife, track, time) {
  const at = trackAt(track, knife.dist);
  const swing = Math.sin(time * 2.1 + knife.phase) * 1.05;
  const bladeAngle = at.angle + Math.PI / 2 + swing;
  return {
    x: at.x + Math.cos(bladeAngle) * knife.len,
    y: at.y + Math.sin(bladeAngle) * knife.len,
    pivot: at,
    angle: bladeAngle,
  };
}

function ovenState(oven, time) {
  const cycle = (time + oven.phase * 1.7) % 4.2;
  if (cycle < 2.4) return 'idle';
  if (cycle < 3.0) return 'warn';
  return 'burst';
}

function stepKartTrack(world, kart, dt) {
  const near = nearestSample(world.track, kart.x, kart.y, kart.hint);
  kart.hint = near.index;
  const sample = near.sample;
  const raw = sample.dist + (kart.x - sample.x) * Math.cos(sample.angle) + (kart.y - sample.y) * Math.sin(sample.angle);
  // Normalize the step across the start/finish line: raw wraps by a full
  // lap there, so a plain difference would jump by -total and the lap
  // would never count. Modulo first, then fold into [-total/2, total/2].
  let delta = (raw - kart.trackDist) % world.track.total;
  if (delta > world.track.total / 2) delta -= world.track.total;
  if (delta < -world.track.total / 2) delta += world.track.total;
  kart.trackDist += delta;
  const lap = Math.floor(kart.trackDist / world.track.total);
  if (lap > kart.lap) {
    kart.lap = lap;
    if (kart === world.karts[0] && lap <= LAPS) world.lapFlash = 1.2;
  }
  kart.mud = false;
  for (const mud of world.muds) {
    if (Math.hypot(kart.x - mud.x, kart.y - mud.y) < mud.r) kart.mud = true;
  }
  kart.offRoad = near.dist > ROAD_WIDTH / 2 + 6;
  if (kart.offRoad) kart.speed *= 1 - 1.1 * dt;
  if (kart.trackDist >= LAPS * world.track.total && !kart.finished) {
    kart.finished = true;
    kart.finishTime = world.raceTime;
    world.finishOrder.push(kart);
    if (kart === world.karts[0]) {
      endRace(world, true, null);
    } else if (world.state === 'play') {
      endRace(world, false, kart.name === 'Farmer Bram' ? 'Farmer Bram' : 'the farmer');
    }
  }
}

export function stepWorld(world, input, dt) {
  if (world.state !== 'play') return;
  world.time += dt;
  if (world.countdown > 0) {
    world.countdown -= dt;
    return;
  }
  world.raceTime += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 40 * dt);
  if (world.lapFlash > 0) world.lapFlash -= dt;
  const player = world.karts[0];
  const useInput = input || { up: false, down: false, left: false, right: false, dash: false };
  if (player.invuln > 0) player.invuln -= dt;
  if (useInput.dash && player.boostCharges > 0 && player.boostTime <= 0 && player.spin <= 0) {
    player.boostCharges -= 1;
    player.boostTime = BOOST_SECONDS;
  }
  if (player.boostTime > 0) player.boostTime -= dt;
  driveKart(world, player, useInput, dt);
  // Rivals.
  for (let i = 1; i < world.karts.length; i += 1) {
    const kart = world.karts[i];
    const base = i === 1 ? RIVAL.farmerBase : i === 2 ? RIVAL.cleaverBase : RIVAL.roasterBase;
    const gap = player.trackDist - kart.trackDist;
    const band = 1 + Math.max(-RIVAL.rubberBand, Math.min(RIVAL.rubberBand, gap / 900));
    const ai = aiInput(world, kart, dt);
    const savedMax = KART.maxSpeed;
    // Rivals run at their own pace: cap their speed by scaling accel.
    const target = base * band * (kart.slowUntil > world.time ? 0.45 : 1);
    if (kart.speed > target) kart.speed = Math.max(target, kart.speed - 420 * dt);
    driveKart(world, kart, ai, dt);
    if (kart.speed > target) kart.speed = target;
    void savedMax;
  }
  for (const kart of world.karts) stepKartTrack(world, kart, dt);
  if (world.state !== 'play') return;
  // Pickups.
  for (const pickup of world.pickups) {
    if (pickup.taken) {
      if (world.time > pickup.respawn) pickup.taken = false;
      continue;
    }
    if (Math.hypot(player.x - pickup.x, player.y - pickup.y) < 34) {
      pickup.taken = true;
      pickup.respawn = world.time + 8;
      if (pickup.kind === 'corn') { player.boostCharges = Math.min(3, player.boostCharges + 1); world.score += SCORE.corn; world.message = 'Corn boost! Press SPACE to dash.'; }
      if (pickup.kind === 'feather') { player.shield = true; world.score += SCORE.feather; world.message = 'Feather shield!'; }
      if (pickup.kind === 'pie') { player.hearts = Math.min(KART.hearts, player.hearts + 1); world.score += SCORE.pie; world.message = 'Pumpkin pie! +1 heart.'; }
    }
  }
  // Pumpkins roll across the road.
  for (const p of world.pumpkins) {
    p.t += (p.speed * dt) / (ROAD_WIDTH + 90);
    if (p.t > 1.35) { p.t = -0.35; p.dir *= -1; }
    const nx = Math.cos(p.at.angle + Math.PI / 2);
    const ny = Math.sin(p.at.angle + Math.PI / 2);
    const lat = (p.t - 0.5) * (ROAD_WIDTH + 90) * p.dir;
    p.x = p.at.x + nx * lat;
    p.y = p.at.y + ny * lat;
    for (const kart of world.karts) {
      if (Math.hypot(kart.x - p.x, kart.y - p.y) < 40) {
        if (kart === player) damagePlayer(world, 1, 'Squashed by a pumpkin!');
        else { kart.speed *= 0.4; kart.slowUntil = world.time + 1.5; }
        p.t = 1.4;
      }
    }
  }
  // Swinging carving knives.
  for (const knife of world.knives) {
    const tip = knifeTip(knife, world.track, world.time);
    knife.tip = tip;
    for (const kart of world.karts) {
      const d = Math.hypot(kart.x - tip.x, kart.y - tip.y);
      if (d < KART.radius + 10) {
        if (kart === player) damagePlayer(world, 1, 'Sliced by a carving knife!');
        else { kart.speed *= 0.5; kart.slowUntil = world.time + 1; }
      }
    }
  }
  // Oven fire gates in the kitchen stretch.
  for (const oven of world.ovens) {
    oven.state = ovenState(oven, world.time);
    const at = trackAt(world.track, oven.dist);
    oven.at = at;
    if (oven.state === 'burst') {
      for (const kart of world.karts) {
        const along = (kart.x - at.x) * Math.cos(at.angle) + (kart.y - at.y) * Math.sin(at.angle);
        const across = Math.abs((kart.x - at.x) * Math.cos(at.angle + Math.PI / 2) + (kart.y - at.y) * Math.sin(at.angle + Math.PI / 2));
        if (Math.abs(along) < 26 && across < ROAD_WIDTH / 2 + 10) {
          if (kart === player) damagePlayer(world, 1, 'Roasted by the oven!');
          else { kart.speed *= 0.5; kart.slowUntil = world.time + 1; }
        }
      }
    }
  }
  // Hay bales: a bounce and a speed loss, never a spin or a heart.
  for (const bale of world.bales) {
    for (const kart of world.karts) {
      const d = Math.hypot(kart.x - bale.x, kart.y - bale.y);
      if (d < bale.r + KART.radius - 4) {
        const push = Math.atan2(kart.y - bale.y, kart.x - bale.x);
        kart.x = bale.x + Math.cos(push) * (bale.r + KART.radius);
        kart.y = bale.y + Math.sin(push) * (bale.r + KART.radius);
        kart.speed *= 0.45;
      }
    }
  }
  // Farmer Bram catches the turkey on contact.
  const farmer = world.karts[1];
  if (player.catchCooldown > 0) player.catchCooldown -= dt;
  if (player.catchCooldown <= 0 && Math.hypot(player.x - farmer.x, player.y - farmer.y) < 48) {
    player.catchCooldown = 4;
    // Knock the farmer back along the track (move his kart, not just his
    // progress counter — progress is recomputed from position each step)
    // and slow him down so he cannot grab the turkey again at once.
    const back = trackAt(world.track, farmer.trackDist - 400);
    farmer.x = back.x;
    farmer.y = back.y;
    farmer.angle = back.angle;
    farmer.hint = back.index;
    farmer.speed *= 0.35;
    farmer.slowUntil = world.time + 2;
    damagePlayer(world, 1, 'Farmer Bram grabbed you!');
  }
  // Distance score ticks up as the turkey races; pickups and bonuses add
  // on top via world.score (see displayScore).
  world.distanceScore = Math.floor((player.lap * world.track.total + Math.max(0, player.trackDist)) / 10);
  const rank = rankOf(world, player);
  if (rank < player.prevRank || (rank === 1 && player.prevRank !== 1)) {
    if (player.prevRank > 1 && rank === 1) world.message = 'You took the lead!';
  }
  player.prevRank = rank;
}

// Shot staging: place the race where a screenshot wants it.
export function setShot(world, name) {
  if (name === 'title') {
    world.state = 'title';
    placeKartsAtStart(world);
    return;
  }
  if (name === 'play') {
    startRace(world);
    world.countdown = 0;
    return;
  }
  if (name === 'kitchen') {
    startRace(world);
    world.countdown = 0;
    const base = 0.62 * world.track.total;
    world.karts.forEach((kart, i) => {
      kart.trackDist = base + world.track.total - 200 + i * 60;
      kart.lap = 1;
      const at = trackAt(world.track, kart.trackDist);
      const nx = Math.cos(at.angle + Math.PI / 2);
      const ny = Math.sin(at.angle + Math.PI / 2);
      const side = (i % 2 === 0 ? -1 : 1) * 30;
      kart.x = at.x + nx * side;
      kart.y = at.y + ny * side;
      kart.angle = at.angle;
      kart.speed = 300;
      kart.hint = at.index;
    });
    world.karts[0].boostCharges = 1;
    return;
  }
  if (name === 'end') {
    startRace(world);
    world.countdown = 0;
    const base = LAPS * world.track.total - 220;
    world.karts.forEach((kart, i) => {
      kart.trackDist = base - i * 170;
      kart.lap = LAPS - 1;
      const at = trackAt(world.track, kart.trackDist);
      const nx = Math.cos(at.angle + Math.PI / 2);
      const ny = Math.sin(at.angle + Math.PI / 2);
      const side = (i % 2 === 0 ? -1 : 1) * 28;
      kart.x = at.x + nx * side;
      kart.y = at.y + ny * side;
      kart.angle = at.angle;
      kart.speed = 330;
      kart.hint = at.index;
    });
    world.karts[0].boostCharges = 1;
    world.karts[0].hearts = 2;
    // A staged final lap reads as a full race: the clock shows a real
    // 3-lap time, not the half second the staging took.
    world.raceTime = 24.0;
  }
}
