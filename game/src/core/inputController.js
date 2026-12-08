/**
 * Keyboard + mouse input capture with 140 ms action buffer and ground-plane pointer aim.
 */
export function createInputController(canvas, onImmediateAction) {
  const keys = new Set();
  const input = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    mouseX: 0,
    mouseY: 0,
    mouseWorld: null,
    mouseActive: false,
    passBuffer: 0,
    throughOrTrapBuffer: 0,
    switchBuffer: 0,
    tackleBuffer: 0,
    shootHeld: false,
    shootRelease: false,
  };

  function recomputeAxes() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    const len = Math.hypot(x, y);
    input.moveX = len > 0 ? x / len : 0;
    input.moveY = len > 0 ? y / len : 0;
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  function isShootKey(code) {
    return code === 'KeyF' || code === 'KeyL' || code === 'KeyX';
  }

  function onKeyDown(e) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat && !isShootKey(e.code)) return;

    keys.add(e.code);
    recomputeAxes();

    if (e.code === 'Space' || e.code === 'KeyJ') input.passBuffer = 0.14;
    if (e.code === 'KeyE' || e.code === 'KeyK') input.throughOrTrapBuffer = 0.14;
    if (e.code === 'KeyQ' || e.code === 'Tab') input.switchBuffer = 0.14;
    if (isShootKey(e.code)) {
      if (!input.shootHeld) {
        input.shootHeld = true;
        input.tackleBuffer = 0.14;
      }
    }
    if (onImmediateAction) onImmediateAction(e.code);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    recomputeAxes();
    if (isShootKey(e.code) && input.shootHeld) {
      input.shootHeld = false;
      input.shootRelease = true;
    }
  }

  function updateMouseCoords(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
    input.mouseActive = true;
  }

  function onMouseDown(e) {
    updateMouseCoords(e);
    if (onImmediateAction && onImmediateAction('POINTER_DOWN', { x: input.mouseX, y: input.mouseY, button: e.button })) {
      return;
    }
    if (e.button === 0) {
      input.passBuffer = 0.14;
    } else if (e.button === 2) {
      input.shootHeld = true;
      input.tackleBuffer = 0.14;
    }
  }

  function onMouseUp(e) {
    updateMouseCoords(e);
    if (e.button === 2 && input.shootHeld) {
      input.shootHeld = false;
      input.shootRelease = true;
    }
  }

  function tickBuffers(dt) {
    input.passBuffer = Math.max(0, input.passBuffer - dt);
    input.throughOrTrapBuffer = Math.max(0, input.throughOrTrapBuffer - dt);
    input.switchBuffer = Math.max(0, input.switchBuffer - dt);
    input.tackleBuffer = Math.max(0, input.tackleBuffer - dt);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => {
    keys.clear();
    recomputeAxes();
    input.shootHeld = false;
  });
  canvas.addEventListener('mousemove', updateMouseCoords);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    state: input,
    tickBuffers,
    clearActions() {
      input.passBuffer = 0;
      input.throughOrTrapBuffer = 0;
      input.switchBuffer = 0;
      input.tackleBuffer = 0;
      input.shootHeld = false;
      input.shootRelease = false;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', updateMouseCoords);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
    },
  };
}
