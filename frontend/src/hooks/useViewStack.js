import { useState } from 'react';

// 탭 안에서 화면을 쌓아 이동하는 간단한 스택. view는 { name, ...props } 객체.
export default function useViewStack(initial = [{ name: 'main' }]) {
  const [stack, setStack] = useState(initial);
  return {
    view: stack[stack.length - 1],
    canBack: stack.length > 1,
    push: (view) => setStack((s) => [...s, view]),
    pop: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)),
    reset: (...views) => setStack(views.length ? views : [{ name: 'main' }]),
  };
}
