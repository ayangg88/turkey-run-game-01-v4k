// Gobble Kart — boot, the game loop, the title / play / pause / end
// states and the ?shot= scenes. Keyboard and mouse both work; the game
// never needs the network.
import { STEP, VIEW } from './config.js';
import { bindInput, consumeDashPressed, KEYS } from './input.js';
import { sfx, startEngine, setEngine, stopEngine, toggleMute } from './audio.js';
import { createWorld, displayScore, rankOf, startRace, stepWorld } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

let world = createWorld();

function startGame() {
  world = createWorld();
  startRace(world);
  startEngine();
  sfx.countdown(false);
}

function restart() {
  startGame();
}

function togglePause() {
  if (world.state === 'play') {
    world.state = 'paused';
    stopEngine();
  } else if (world.state === 'paused') {
    world.state = 'play';
    startEngine();
  }
}

bindInput({
  onDashPress() {
    if (world.state === 'title') startGame();
  },
  onPause() { togglePause(); },
  onMute() { toggleMute(); },
  onRestart() { if (world.state !== 'title') restart(); },
  onStart() { if (world.state === 'title') startGame(); },
  onClick(x, y) {
    if (world.state === 'title' && y > 500 && y < 564 && x > VIEW.width / 2 - 170 && x < VIEW.width / 2 + 170) {
      startGame();
    } else if (world.state === 'over' && y > 350 && y < 414 && x > VIEW.width / 2 - 170 && x < VIEW.width / 2 + 170) {
      restart();
    } else if (world.state === 'title') {
      startGame();
    }
  },
});

if (shotName) {
  stageShot(shotName, world);
  render(ctx, world);
  window.__shotDone = true;
} else {
  let last = performance.now();
  let acc = 0;
  let wasOver = false;
  window.__game = {
    get state() { return world.state; },
    get score() { return displayScore(world); },
    get hearts() { return world.karts[0].hearts; },
    get lap() { return world.karts[0].lap; },
    get rank() { return rankOf(world, world.karts[0]); },
    get over() { return world.state === 'over'; },
    get won() { return world.won; },
  };
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (world.state === 'play') {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        const input = {
          up: KEYS.up, down: KEYS.down,
          steer: (KEYS.right ? 1 : 0) - (KEYS.left ? 1 : 0),
          dash: consumeDashPressed(),
        };
        stepWorld(world, input, STEP);
        if (world.state === 'over' && !wasOver) {
          wasOver = true;
          stopEngine();
          if (world.won) sfx.win();
          else sfx.lose();
        }
      }
      setEngine(Math.min(1, Math.abs(world.karts[0].speed) / 385));
    } else {
      world.time += dt;
      consumeDashPressed();
      if (world.state === 'over') wasOver = true;
    }
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}
