// createInput: keyboard + mouse state for Embervale. WASD/arrows move,
// Shift sprints, E / F / click gathers and swings, Q eats a berry,
// 1/2/3 craft, B opens the craft panel, P or Escape pauses, R restarts.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false,
    pressed: new Set(),
    justPressedKeys: new Set(),
  };
  // Shift arrives as 'Shift' (multi-character), but the sprint check reads
  // 'shift': normalise it here so Shift+sprint actually works.
  const keyName = (event) => event.key === 'Shift' ? 'shift' : event.key.length === 1 ? event.key.toLowerCase() : event.key;
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    const name = keyName(event);
    if (!input.keys.has(name)) input.justPressedKeys.add(name);
    input.keys.add(name);
    input.pressed.add(name);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    input.mouseDown = true;
    input.clicked = true;
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

export function inputMoveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('w') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('s') || input.keys.has('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
  return { x, y };
}

export function consumeJustPressed(input, name) {
  if (input.justPressedKeys.has(name)) {
    input.justPressedKeys.delete(name);
    return true;
  }
  return false;
}

export function consumeClick(input) {
  if (input.clicked) {
    input.clicked = false;
    return true;
  }
  return false;
}

export function endFrameInput(input) {
  input.clicked = false;
  input.justPressedKeys.clear();
}
