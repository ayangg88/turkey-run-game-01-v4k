// Gobble Kart renderer: the whole farm from above — grass, dirt road,
// barn and kitchen stretches, fences, trees, the karts, and the HUD.
// Everything is drawn with canvas shapes; no image assets.
import { VIEW, ROAD_WIDTH, LAPS } from './config.js';
import { displayScore, rankOf, zoneAt, trackAt } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || '800'} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 6);
  ctx.strokeStyle = 'rgba(20, 20, 20, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color || '#fff';
  ctx.fillText(str, x, y);
}

function drawFarm(ctx, world) {
  const track = world.track;
  // Grass with mow stripes.
  ctx.fillStyle = '#5da24a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 0; y < VIEW.height; y += 64) ctx.fillRect(0, y, VIEW.width, 32);
  // Cornfield patch (bottom-left) and pond (top-left).
  ctx.fillStyle = '#7a9e2e';
  for (let i = 0; i < 40; i += 1) {
    const x = 30 + (i % 8) * 16;
    const y = 620 + Math.floor(i / 8) * 16;
    ctx.fillRect(x, y, 4, 12);
  }
  ctx.fillStyle = '#4a90c2';
  ctx.beginPath();
  ctx.ellipse(80, 120, 70, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6ab3e0';
  ctx.beginPath();
  ctx.ellipse(80, 120, 52, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  // Trees.
  const trees = [[60, 260], [1200, 620], [1230, 300], [90, 480], [1180, 90]];
  for (const [x, y] of trees) {
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(x - 4, y - 4, 8, 14);
    ctx.fillStyle = '#2f7a33';
    ctx.beginPath();
    ctx.arc(x, y - 16, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f9a44';
    ctx.beginPath();
    ctx.arc(x - 8, y - 10, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  // Barn (right side) and farmhouse/kitchen (top).
  ctx.fillStyle = '#8a2f23';
  roundRect(ctx, 1155, 300, 110, 130, 8);
  ctx.fill();
  ctx.fillStyle = '#6b241a';
  ctx.beginPath();
  ctx.moveTo(1150, 305);
  ctx.lineTo(1210, 255);
  ctx.lineTo(1270, 305);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'BARN', 1210, 360, 20, '#ffd9a0', 'center', '800');
  ctx.fillStyle = '#d8c9a3';
  roundRect(ctx, 520, 18, 240, 66, 8);
  ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.moveTo(515, 24);
  ctx.lineTo(640, -8);
  ctx.lineTo(765, 24);
  ctx.closePath();
  ctx.fill();
  // The kitchen window: the finish line's home.
  ctx.fillStyle = '#ffe9a8';
  roundRect(ctx, 606, 38, 68, 34, 4);
  ctx.fill();
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(640, 38);
  ctx.lineTo(640, 72);
  ctx.moveTo(606, 55);
  ctx.lineTo(674, 55);
  ctx.stroke();
  text(ctx, 'KITCHEN', 640, 96, 15, '#fff', 'center', '800');
  // Road: dark edge, dirt centre, dashed line.
  const pts = track.pts;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.closePath();
  ctx.strokeStyle = '#6b4a26';
  ctx.lineWidth = ROAD_WIDTH + 14;
  ctx.stroke();
  ctx.strokeStyle = '#c9a06a';
  ctx.lineWidth = ROAD_WIDTH;
  ctx.stroke();
  // Zone tints: barn stretch wooden, kitchen stretch tiled.
  ctx.save();
  ctx.beginPath();
  pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = 'rgba(122, 74, 33, 0.18)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();
  ctx.setLineDash([26, 30]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  // Start/finish chequered line.
  const start = trackAt(track, 0);
  const nx = Math.cos(start.angle + Math.PI / 2);
  const ny = Math.sin(start.angle + Math.PI / 2);
  for (let i = -5; i < 5; i += 1) {
    ctx.fillStyle = (i % 2 === 0) ? '#111' : '#fff';
    ctx.fillRect(start.x + nx * i * 15 - 7, start.y + ny * i * 15 - 7, 15, 15);
  }
  // Fences along the outside.
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 5;
  for (let d = 0; d < track.total; d += 64) {
    const at = trackAt(track, d);
    const ox = Math.cos(at.angle + Math.PI / 2) * (ROAD_WIDTH / 2 + 18);
    const oy = Math.sin(at.angle + Math.PI / 2) * (ROAD_WIDTH / 2 + 18);
    ctx.beginPath();
    ctx.moveTo(at.x + ox - 8, at.y + oy - 8);
    ctx.lineTo(at.x + ox + 8, at.y + oy + 8);
    ctx.stroke();
  }
  // Mud patches.
  for (const mud of world.muds) {
    ctx.fillStyle = '#6b4a26';
    ctx.beginPath();
    ctx.ellipse(mud.x, mud.y, mud.r, mud.r * 0.6, mud.angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5a30';
    ctx.beginPath();
    ctx.ellipse(mud.x, mud.y, mud.r * 0.6, mud.r * 0.35, mud.angle, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hay bales.
  for (const bale of world.bales) {
    ctx.fillStyle = '#d8b45a';
    ctx.beginPath();
    ctx.arc(bale.x, bale.y, bale.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a8823a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bale.x, bale.y, bale.r * 0.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bale.x, bale.y, bale.r * 0.3, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Pickups.
  for (const p of world.pickups) {
    if (p.taken) continue;
    const bob = Math.sin(world.time * 3 + p.dist) * 2;
    if (p.kind === 'corn') {
      ctx.fillStyle = '#f7c948';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + bob, 10, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a7a2a';
      ctx.fillRect(p.x - 8, p.y + bob + 12, 16, 4);
    } else if (p.kind === 'feather') {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + bob, 7, 14, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9c9c9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + bob - 12);
      ctx.lineTo(p.x + 4, p.y + bob + 12);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#d88a2e';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + bob - 12);
      ctx.lineTo(p.x + 13, p.y + bob + 10);
      ctx.lineTo(p.x - 13, p.y + bob + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a85a1a';
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob + 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Pumpkins rolling across the road.
  for (const p of world.pumpkins) {
    ctx.fillStyle = '#e07a1e';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85a10';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#3f7a2a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 18);
    ctx.lineTo(p.x + 6, p.y - 28);
    ctx.stroke();
  }
  // Swinging carving knives.
  for (const knife of world.knives) {
    if (!knife.tip) continue;
    const { pivot } = knife.tip;
    ctx.strokeStyle = '#4a3a26';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y - 60);
    ctx.lineTo(pivot.x, pivot.y);
    ctx.stroke();
    ctx.save();
    ctx.translate(knife.tip.x, knife.tip.y);
    ctx.rotate(knife.tip.angle);
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(34, -3);
    ctx.lineTo(34, 3);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(-14, -6, 14, 12);
    ctx.restore();
  }
  // Oven fire gates.
  for (const oven of world.ovens) {
    const at = oven.at || trackAt(track, oven.dist);
    const across = at.angle + Math.PI / 2;
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(across);
    ctx.fillStyle = '#3a3a3a';
    roundRect(ctx, -ROAD_WIDTH / 2 - 6, -16, ROAD_WIDTH + 12, 32, 6);
    ctx.fill();
    if (oven.state === 'warn') {
      ctx.fillStyle = 'rgba(255, 120, 0, 0.55)';
      roundRect(ctx, -ROAD_WIDTH / 2, -12, ROAD_WIDTH, 24, 4);
      ctx.fill();
    }
    if (oven.state === 'burst') {
      for (let i = 0; i < 9; i += 1) {
        const fx = -ROAD_WIDTH / 2 + 12 + i * ((ROAD_WIDTH - 24) / 8);
        const h = 26 + Math.sin(world.time * 22 + i * 1.7) * 10;
        ctx.fillStyle = i % 2 === 0 ? '#ff7a00' : '#ffd23e';
        ctx.beginPath();
        ctx.moveTo(fx - 8, 14);
        ctx.lineTo(fx, 14 - h);
        ctx.lineTo(fx + 8, 14);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
    if (oven.state === 'warn' || oven.state === 'burst') {
      text(ctx, 'OVEN!', at.x, at.y - 34, 13, '#ffb347', 'center', '800');
    }
  }
}

function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.rotate(kart.angle);
  // Wheels.
  ctx.fillStyle = '#1a1a1a';
  const wheel = (x, y) => { ctx.fillRect(x - 8, y - 5, 16, 10); };
  wheel(-14, -22);
  wheel(-14, 12);
  wheel(14, -22);
  wheel(14, 12);
  if (kart.kind === 'farmer') {
    // Tractor: green body, big rear wheels, cab, farmer with hat.
    ctx.fillStyle = '#3f6b2a';
    roundRect(ctx, -24, -16, 48, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#2a4a1a';
    ctx.fillRect(-24, -20, 10, 40);
    ctx.fillStyle = '#d8c27a';
    roundRect(ctx, -6, -13, 18, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(6, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath();
    ctx.arc(6, -3, 10, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-4, -6, 20, 4);
  } else if (kart.kind === 'rival') {
    ctx.fillStyle = kart.color;
    roundRect(ctx, -24, -15, 48, 30, 8);
    ctx.fill();
    ctx.fillStyle = kart.accent;
    ctx.beginPath();
    ctx.arc(8, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // The turkey in a wheelbarrow-kart.
    ctx.fillStyle = '#8a5a2a';
    roundRect(ctx, -24, -14, 44, 28, 6);
    ctx.fill();
    ctx.strokeStyle = '#6b4520';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, -12);
    ctx.lineTo(-34, -18);
    ctx.moveTo(-24, 12);
    ctx.lineTo(-34, 18);
    ctx.stroke();
    // Tail feathers fanning out behind.
    ctx.fillStyle = '#7a4a1e';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(-22, 0);
      ctx.rotate(i * 0.45);
      ctx.beginPath();
      ctx.ellipse(-12, 0, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#a85a1e';
    ctx.beginPath();
    ctx.arc(2, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c96a1e';
    ctx.beginPath();
    ctx.arc(14, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9a1e';
    ctx.beginPath();
    ctx.moveTo(21, -2);
    ctx.lineTo(29, 0);
    ctx.lineTo(21, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(16, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(17, -3, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d43a2a';
    ctx.beginPath();
    ctx.arc(15, 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Shield ring.
  if (kart.shield) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(kart.x, kart.y, 32 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Boost flame.
  if (kart.boostTime > 0) {
    ctx.fillStyle = '#ff9a1e';
    ctx.beginPath();
    ctx.moveTo(kart.x - Math.cos(kart.angle) * 26, kart.y - Math.sin(kart.angle) * 26);
    ctx.lineTo(kart.x - Math.cos(kart.angle) * 44, kart.y - Math.sin(kart.angle) * 44);
    ctx.lineTo(kart.x - Math.cos(kart.angle) * 26, kart.y - Math.sin(kart.angle) * 26);
    ctx.closePath();
    ctx.fill();
  }
  // Name tag.
  text(ctx, kart.name, kart.x, kart.y - 40, 13, '#fff', 'center', '700');
}

function drawHud(ctx, world) {
  const player = world.karts[0];
  const rank = rankOf(world, player);
  const suffix = rank === 1 ? 'st' : rank === 2 ? 'nd' : rank === 3 ? 'rd' : 'th';
  // Top bar.
  ctx.fillStyle = 'rgba(20, 24, 16, 0.72)';
  roundRect(ctx, 12, 10, 380, 78, 12);
  ctx.fill();
  text(ctx, `${rank}${suffix}`, 62, 44, 40, rank === 1 ? '#ffd23e' : '#fff', 'center', '900');
  text(ctx, 'PLACE', 62, 72, 12, '#cfd8c9', 'center', '700');
  text(ctx, `LAP ${Math.min(LAPS, player.lap + 1)}/${LAPS}`, 150, 36, 22, '#fff', 'center', '800');
  text(ctx, zoneAt(world.track, player.trackDist), 150, 62, 14, '#ffd23e', 'center', '700');
  text(ctx, `SCORE ${displayScore(world)}`, 300, 36, 20, '#fff', 'center', '800');
  text(ctx, `${Math.floor(world.raceTime)}s`, 300, 62, 14, '#cfd8c9', 'center', '700');
  // Hearts + boost, top-right.
  ctx.fillStyle = 'rgba(20, 24, 16, 0.72)';
  roundRect(ctx, VIEW.width - 232, 10, 220, 78, 12);
  ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < player.hearts ? '#e8452a' : 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(VIEW.width - 196 + i * 34, 36, 12, 0, Math.PI * 2);
    ctx.fill();
    if (i >= player.hearts) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  text(ctx, 'HEARTS', VIEW.width - 162, 64, 12, '#cfd8c9', 'center', '700');
  text(ctx, `BOOST ${'🌽'.repeat(player.boostCharges)}${player.boostCharges === 0 ? '—' : ''}`, VIEW.width - 70, 36, 18, '#ffd23e', 'center', '800');
  text(ctx, `${Math.abs(Math.round(player.speed * 0.6))} km/h`, VIEW.width - 70, 64, 13, '#cfd8c9', 'center', '700');
  // Lap progress bar with all four racers.
  const barX = 420;
  const barW = VIEW.width - 840;
  ctx.fillStyle = 'rgba(20, 24, 16, 0.72)';
  roundRect(ctx, barX - 10, VIEW.height - 44, barW + 20, 32, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX, VIEW.height - 32, barW, 8, 4);
  ctx.fill();
  for (const kart of world.karts) {
    const frac = Math.min(1, Math.max(0, kart.trackDist / (world.track.total * LAPS)));
    ctx.fillStyle = kart.color;
    ctx.beginPath();
    ctx.arc(barX + frac * barW, VIEW.height - 28, kart === player ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  text(ctx, 'LAP PROGRESS', barX + barW / 2, VIEW.height - 52, 11, '#fff', 'center', '700');
  // Message toast.
  if (world.message && world.state === 'play') {
    text(ctx, world.message, VIEW.width / 2, 118, 20, '#fff', 'center', '800');
  }
  // Countdown.
  if (world.countdown > 0 && world.state === 'play') {
    const n = Math.ceil(world.countdown);
    text(ctx, n > 0 ? String(n) : 'GO!', VIEW.width / 2, VIEW.height / 2 - 40, 90, n > 0 ? '#fff' : '#7ddb4a', 'center', '900');
  }
  if (world.lapFlash > 0) {
    text(ctx, `LAP ${Math.min(LAPS, player.lap + 1)}`, VIEW.width / 2, 160, 34, '#ffd23e', 'center', '900');
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20, 20, 10, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'GOBBLE KART', VIEW.width / 2, 130, 84, '#ffd23e', 'center', '900');
  text(ctx, 'FARMYARD GRAND PRIX', VIEW.width / 2, 195, 30, '#fff', 'center', '800');
  text(ctx, 'The turkey vs Farmer Bram — 3 laps, first through the', VIEW.width / 2, 245, 20, '#fff', 'center', '600');
  text(ctx, 'kitchen window ESCAPES. The farmer is right behind you.', VIEW.width / 2, 272, 20, '#fff', 'center', '600');
  ctx.fillStyle = 'rgba(20, 24, 16, 0.8)';
  roundRect(ctx, VIEW.width / 2 - 330, 310, 660, 150, 14);
  ctx.fill();
  text(ctx, 'DRIVE', 400, 340, 18, '#ffd23e', 'center', '800');
  text(ctx, '↑ / W accelerate   ↓ / S brake   ← → steer', 400, 368, 17, '#fff', 'center', '600');
  text(ctx, 'SPACE dash (corn boost)   P pause   M mute', 400, 394, 17, '#fff', 'center', '600');
  text(ctx, 'DODGE', 880, 340, 18, '#ffd23e', 'center', '800');
  text(ctx, 'carving knives • oven fire • pumpkins', 880, 368, 17, '#fff', 'center', '600');
  text(ctx, 'mud • hay bales • the farmer himself', 880, 394, 17, '#fff', 'center', '600');
  text(ctx, 'GRAB', 640, 428, 18, '#ffd23e', 'center', '800');
  text(ctx, 'corn = boost   feather = shield   pie = +1 heart', 640, 452, 17, '#fff', 'center', '600');
  ctx.fillStyle = '#e8452a';
  roundRect(ctx, VIEW.width / 2 - 170, 500, 340, 64, 14);
  ctx.fill();
  text(ctx, 'PRESS SPACE TO RACE', VIEW.width / 2, 533, 26, '#fff', 'center', '900');
  text(ctx, '3 LAPS • FIRST TO THE KITCHEN WINDOW ESCAPES', VIEW.width / 2, 600, 16, '#ffd23e', 'center', '700');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 10, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', VIEW.width / 2, VIEW.height / 2 - 20, 64, '#fff', 'center', '900');
  text(ctx, 'Press P to keep racing', VIEW.width / 2, VIEW.height / 2 + 40, 20, '#cfd8c9', 'center', '600');
}

function drawEnd(ctx, world) {
  const player = world.karts[0];
  ctx.fillStyle = world.won ? 'rgba(20, 60, 20, 0.72)' : 'rgba(60, 15, 10, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (world.won) {
    // Confetti.
    for (let i = 0; i < 60; i += 1) {
      const x = (i * 173) % VIEW.width;
      const y = (i * 97 + world.time * 40) % 300;
      ctx.fillStyle = ['#ffd23e', '#e8452a', '#7ddb4a', '#4a90c2'][i % 4];
      ctx.fillRect(x, y, 8, 12);
    }
  }
  text(ctx, world.won ? 'ESCAPED!' : 'CAUGHT!', VIEW.width / 2, 180, 88, world.won ? '#7ddb4a' : '#ff6a4a', 'center', '900');
  text(ctx, world.message, VIEW.width / 2, 250, 24, '#fff', 'center', '700');
  const rank = rankOf(world, player);
  text(ctx, `Finished ${rank}${rank === 1 ? 'st' : rank === 2 ? 'nd' : rank === 3 ? 'rd' : 'th'}  •  Time ${world.raceTime.toFixed(1)}s  •  Score ${displayScore(world)}`, VIEW.width / 2, 300, 20, '#fff', 'center', '600');
  ctx.fillStyle = '#e8452a';
  roundRect(ctx, VIEW.width / 2 - 170, 350, 340, 64, 14);
  ctx.fill();
  text(ctx, 'PRESS R TO RACE AGAIN', VIEW.width / 2, 383, 24, '#fff', 'center', '900');
  text(ctx, world.won ? 'The turkey lives to gobble another day.' : 'Thanksgiving dinner is served. Try again!', VIEW.width / 2, 460, 17, '#cfd8c9', 'center', '600');
}

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawFarm(ctx, world);
  for (const kart of world.karts) drawKart(ctx, kart, world.time);
  ctx.restore();
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'play' || world.state === 'over') drawHud(ctx, world);
  if (world.state === 'paused') drawPaused(ctx);
  if (world.state === 'over') drawEnd(ctx, world);
}
