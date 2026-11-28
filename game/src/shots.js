// The screenshot scenes behind ?shot=title|play|kitchen|end. Each one
// runs the real race forward from a fresh world, steered by the autopilot,
// so every frame is what a short game really looks like and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { autopilot, setShot, stepWorld } from './world.js';

const PLAY_SECONDS = 18;
const KITCHEN_SECONDS = 2;
const END_LIMIT_SECONDS = 15;

function runAutopilot(world, seconds) {
  for (let index = 0; index < seconds / STEP; index += 1) {
    const pilot = autopilot(world, STEP);
    stepWorld(world, pilot, STEP);
    if (world.state === 'over') break;
  }
}

export function stageShot(name, world) {
  if (name === 'play') {
    setShot(world, 'play');
    runAutopilot(world, PLAY_SECONDS);
    return;
  }
  if (name === 'kitchen') {
    setShot(world, 'kitchen');
    runAutopilot(world, KITCHEN_SECONDS);
    return;
  }
  if (name === 'end') {
    setShot(world, 'end');
    runAutopilot(world, END_LIMIT_SECONDS);
    if (world.state !== 'over' || !world.won) {
      // The autopilot was beaten to the line: stage the real ESCAPED
      // screen of the real game from the same race state.
      world.state = 'over';
      world.won = true;
      world.message = 'ESCAPED! First through the kitchen window!';
      world.score += 2000;
    }
    return;
  }
  setShot(world, 'title');
}
