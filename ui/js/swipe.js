// Swipe gestures with pointer events (touch, pen and mouse).
//   import {swipeable} from '/ui/js/swipe.js';
//   const off = swipeable(el, {onLeft, onRight, onDown, onTap, follow});
// The element (or `follow`) moves with the finger and springs back. A press that starts on a
// button, link or field keeps its own behaviour unless that button has data-ui-swipe-through.

export function swipeable(target, {onLeft, onRight, onDown, onTap, follow} = {}) {
  const mover = follow || target;
  let id = null, x0 = 0, y0 = 0, dx = 0, dy = 0, t0 = 0;
  const reset = () => { mover.style.transition = ''; mover.style.transform = ''; mover.style.opacity = ''; };
  const down = e => {
    if (e.button || e.target.closest('button:not([data-ui-swipe-through]), a, input, select, textarea')) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = dy = 0; t0 = performance.now();
    mover.style.transition = 'none';
  };
  const move = e => {
    if (e.pointerId !== id) return;
    dx = e.clientX - x0; dy = e.clientY - y0;
    const sideways = (onLeft || onRight) && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy);
    const downward = onDown && dy > 8 && dy > Math.abs(dx);
    if (!sideways && !downward) return;
    try { target.setPointerCapture(id); } catch { /* pointer already gone */ }
    if (sideways) { mover.style.transform = `translateX(${dx}px)`; mover.style.opacity = String(1 - Math.min(.6, Math.abs(dx) / 300)); }
    else mover.style.transform = `translateY(${dy}px)`;
  };
  const end = e => {
    if (e.pointerId !== id) return;
    id = null; reset();
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? onLeft : onRight)?.(e);
    else if (onDown && dy > 80 && dy > Math.abs(dx)) onDown(e);
    else if (onTap && e.type === 'pointerup' && Math.abs(dx) < 8 && Math.abs(dy) < 8 && performance.now() - t0 < 500) onTap(e);
  };
  target.addEventListener('pointerdown', down);
  target.addEventListener('pointermove', move);
  target.addEventListener('pointerup', end);
  target.addEventListener('pointercancel', end);
  return function off() {
    reset();
    target.removeEventListener('pointerdown', down); target.removeEventListener('pointermove', move);
    target.removeEventListener('pointerup', end); target.removeEventListener('pointercancel', end);
  };
}
