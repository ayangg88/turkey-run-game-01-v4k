// Keyboard and mouse: arrows/WASD to drive, Space to dash, P pause,
// M mute, R restart, click the big buttons on the title and end screens.
export const KEYS = { up: false, down: false, left: false, right: false, dash: false, dashPressed: false };

export function bindInput(callbacks) {
  const { onDashPress, onPause, onMute, onRestart, onStart, onClick } = callbacks;
  window.addEventListener('keydown', (event) => {
    if (event.code === 'ArrowUp' || event.code === 'KeyW') { KEYS.up = true; event.preventDefault(); }
    if (event.code === 'ArrowDown' || event.code === 'KeyS') { KEYS.down = true; event.preventDefault(); }
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') { KEYS.left = true; event.preventDefault(); }
    if (event.code === 'ArrowRight' || event.code === 'KeyD') { KEYS.right = true; event.preventDefault(); }
    if (event.code === 'Space') {
      if (!event.repeat) { KEYS.dash = true; KEYS.dashPressed = true; onDashPress(); }
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') onPause();
    if (event.code === 'KeyM') onMute();
    if (event.code === 'KeyR') onRestart();
    if (event.code === 'Enter') onStart();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'ArrowUp' || event.code === 'KeyW') KEYS.up = false;
    if (event.code === 'ArrowDown' || event.code === 'KeyS') KEYS.down = false;
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') KEYS.left = false;
    if (event.code === 'ArrowRight' || event.code === 'KeyD') KEYS.right = false;
    if (event.code === 'Space') KEYS.dash = false;
  });
  window.addEventListener('blur', () => {
    KEYS.up = false;
    KEYS.down = false;
    KEYS.left = false;
    KEYS.right = false;
    KEYS.dash = false;
  });
  const canvas = document.getElementById('game');
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    onClick(x, y);
  });
}

export function consumeDashPressed() {
  const pressed = KEYS.dashPressed;
  KEYS.dashPressed = false;
  return pressed;
}
