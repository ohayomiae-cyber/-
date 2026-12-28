// 휴대폰용 조작판. 왼쪽 절반은 떠다니는 스틱, 오른쪽은 버튼 네 개.
import { input } from './input.js';

export function initTouch(root) {
  const pad = root.querySelector('.pad'), knob = pad.querySelector('i'); let id = null, ox = 0, oy = 0;
  const move = t => { const dx = t.clientX - ox, dy = t.clientY - oy, d = Math.hypot(dx, dy), m = Math.min(1, 44 / (d || 1)); knob.style.transform = `translate(${dx * m}px, ${dy * m}px)`; input.setStick(Math.max(-1, Math.min(1, dx / 40)), Math.max(-1, Math.min(1, dy / 40))); };
  pad.addEventListener('touchstart', e => { e.preventDefault(); if (id !== null) return; const t = e.changedTouches[0]; id = t.identifier; ox = t.clientX; oy = t.clientY; const r = pad.getBoundingClientRect(); knob.style.left = ox - r.left + 'px'; knob.style.top = oy - r.top + 'px'; pad.classList.add('on'); input.device = 'touch'; input.aimMode = 'dir'; }, { passive: false });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === id) move(t); }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; pad.classList.remove('on'); knob.style.transform = ''; input.setStick(0, 0); } }; addEventListener('touchend', end); addEventListener('touchcancel', end);
  for (const b of root.querySelectorAll('button')) {
    const act = b.dataset.act; b.addEventListener('touchstart', e => { e.preventDefault(); b.classList.add('on'); input.device = 'touch'; input.aimMode = 'dir'; input.down('t' + act, act); }, { passive: false });
    for (const k of ['touchend', 'touchcancel']) b.addEventListener(k, e => { e.preventDefault(); b.classList.remove('on'); input.up('t' + act); });
  }
}
