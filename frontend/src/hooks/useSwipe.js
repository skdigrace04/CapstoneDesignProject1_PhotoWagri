import { useRef } from 'react';

// 스와이프(손가락·마우스로 밀기) 감지. 요소에 {...useSwipe({ onLeft, onRight, onUp, onDown })} 로 붙인다.
// - 40px 이상, 한 방향이 다른 방향보다 확실히 클 때만 스와이프로 봄 (짧은 터치는 그대로 클릭)
// - 스와이프로 끝난 경우 바로 뒤따르는 클릭(날짜 칸·캐릭터 터치)은 막음
const MIN_DIST = 40;

export default function useSwipe(handlers) {
  const start = useRef(null);
  const latest = useRef(handlers);
  latest.current = handlers;

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };

    const finish = (ev) => {
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      const s = start.current;
      start.current = null;
      if (!s || ev.type === 'pointercancel' || ev.pointerId !== s.id) return;

      const dx = ev.clientX - s.x;
      const dy = ev.clientY - s.y;
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      if (Math.max(ax, ay) < MIN_DIST) return;

      const h = latest.current;
      let fn;
      if (ax > ay * 1.3) fn = dx < 0 ? h.onLeft : h.onRight;
      else if (ay > ax * 1.3) fn = dy < 0 ? h.onUp : h.onDown;
      if (!fn) return;

      fn();
      // 스와이프 뒤에 오는 클릭 한 번은 무시 (클릭이 안 오면 곧 해제)
      const stop = (ce) => { ce.stopPropagation(); ce.preventDefault(); };
      window.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0);
    };
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  return { onPointerDown };
}
