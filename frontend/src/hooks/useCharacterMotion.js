import { useEffect, useMemo, useRef, useState } from 'react';
import useIdleMotion from './useIdleMotion.js';
import { loadGifFrames } from '../utils/gifFrames.js';

// 캐릭터 모션 재생 규칙 (숫자는 여기서만 바꾸면 됨)
// - 모션(GIF)이 없을 때: 기본 모션(숨쉬기/살랑살랑)만
// - 모션이 막 생겼을 때: 인사(hi) 한 번
// - 그 뒤: 몇 초마다 무작위 모션 (같은 모션 연속 X)
export const MOTION_TIMING = {
  calendar: [6000, 12000], // 캘린더 날짜 칸: 6~12초 간격
  room: [4000, 8000], //      모아보기 방: 4~8초 간격
  maxConcurrent: 3, //        화면 전체에서 동시에 특수 모션을 하는 캐릭터 수
  retry: [1500, 3000], //     자리가 없거나 화면이 안 보일 때 다시 시도하는 간격
  hold: { sit: 1500 }, //     마지막 장면에서 머무는 시간 (앉은 채로 잠깐)
};

let active = 0; // 지금 특수 모션 중인 캐릭터 수 (모든 화면 공통)
const greetings = new Set(); // 모션이 막 생겨서 인사해야 하는 캐릭터 id

const rand = ([min, max]) => min + Math.random() * (max - min);
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// 완료된 모션만 { key: url }
export const readyMotions = (character) =>
  Object.fromEntries(
    Object.entries(character?.motions ?? {})
      .filter(([, m]) => m?.status === 'done' && m.url)
      .map(([key, m]) => [key, m.url]),
  );

// 캐릭터 목록을 새로 받을 때 호출: 모션이 없던 캐릭터에 모션이 생기면 인사 예약
export function noteMotionReadiness(prevList, nextList) {
  const prev = new Map(prevList.map((c) => [c.id, Object.keys(readyMotions(c)).length]));
  for (const c of nextList) {
    const before = prev.get(c.id);
    const now = Object.keys(readyMotions(c)).length;
    // 이미 보던 캐릭터인데 모션이 0개 → 1개 이상이 되면 (방금 만든 캐릭터 포함)
    if (before === 0 && now > 0) greetings.add(c.id);
  }
}

/**
 * 캐릭터 한 마리의 모션 재생.
 * 돌려주는 값: src(지금 보여줄 이미지), idleClass/idleStyle/onAnimationIteration(기본 모션용), playing(특수 모션 중)
 */
// paused: 터치 통통 중에는 다음 특수 모션을 시작하지 않음
export default function useCharacterMotion(character, where = 'calendar', paused = false) {
  const idle = useIdleMotion();
  const [frame, setFrame] = useState(null); // 특수 모션 중 지금 장면 (없으면 기본 이미지)
  const [base, setBase] = useState(null); // 모션이 준비되면 인사 첫 장면을 기본 이미지로 (GIF 와 크기·위치를 맞추기 위해)

  const ready = useMemo(() => readyMotions(character), [character]);
  const readyKey = Object.entries(ready).map(([k, u]) => `${k}=${u}`).sort().join('|');

  const lastMotion = useRef(null); // 바로 전에 한 모션 (연속 방지)
  const runRef = useRef(null); // 지금 실행 상태 (터치로 모션을 멈출 때 사용)
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    // 이번 실행 전용 상태 (모션 목록이 바뀌어 다시 실행돼도 이전 실행과 섞이지 않게)
    const run = { alive: true, timer: null, wake: null, playing: false, cancel: false };
    runRef.current = run;
    const keys = Object.keys(ready);
    if (!keys.length) {
      setBase(null);
      setFrame(null);
      return undefined;
    }

    // 기본 이미지: 인사 첫 장면 (없으면 아무 모션의 첫 장면)
    loadGifFrames(ready.hi ?? ready[keys[0]])
      .then(({ frames }) => run.alive && setBase(frames[0]))
      .catch(() => {});

    // 기다리기: 화면이 사라지면(cleanup) 바로 깨워서 재생을 끝내고 정리하게 함
    const wait = (ms) => new Promise((r) => { run.wake = r; run.timer = setTimeout(r, ms); });

    const schedule = (range) => {
      clearTimeout(run.timer);
      run.timer = setTimeout(tick, rand(range));
    };

    const play = async (key) => {
      run.playing = true;
      run.cancel = false;
      active += 1;
      try {
        const { frames, delays } = await loadGifFrames(ready[key]);
        for (let i = 0; i < frames.length && run.alive && !run.cancel; i++) {
          setFrame(frames[i]);
          // eslint-disable-next-line no-await-in-loop
          await wait(delays[i] || 200);
        }
        const hold = MOTION_TIMING.hold[key];
        if (hold && run.alive && !run.cancel) await wait(hold);
      } catch {
        // GIF 를 못 받으면 이번 차례만 건너뜀
      } finally {
        active -= 1;
        run.playing = false;
        lastMotion.current = key;
        if (run.alive) {
          setFrame(null);
          schedule(MOTION_TIMING[where]);
        }
      }
    };

    function tick() {
      if (!run.alive || run.playing) return;
      if (pausedRef.current || document.hidden || reduceMotion() || active >= MOTION_TIMING.maxConcurrent) {
        schedule(MOTION_TIMING.retry);
        return;
      }
      // 같은 모션 연속은 피함
      const choices = keys.length > 1 ? keys.filter((k) => k !== lastMotion.current) : keys;
      play(choices[Math.floor(Math.random() * choices.length)]);
    }

    // 모션이 막 생긴 캐릭터는 인사부터 (자리 제한 없이 바로)
    if (greetings.has(character.id) && ready.hi && !reduceMotion()) {
      greetings.delete(character.id);
      run.timer = setTimeout(() => play('hi'), 400);
    } else {
      schedule(MOTION_TIMING[where]);
    }

    return () => {
      run.alive = false;
      clearTimeout(run.timer);
      run.wake?.(); // 재생 중이었다면 기다림을 끝내서 finally 에서 동시 재생 수를 줄이게 함
      setFrame(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyKey, where, character.id]);

  // 터치했을 때: 진행 중인 특수 모션을 바로 멈춤 (이어서 재생하지 않고, 다음 무작위 모션은 평소처럼)
  const stop = () => {
    const run = runRef.current;
    if (!run?.playing) return;
    run.cancel = true;
    clearTimeout(run.timer);
    run.wake?.();
    setFrame(null);
  };

  return {
    src: frame ?? base ?? character.image,
    restSrc: base ?? character.image, // 기본 자세 (터치 통통은 항상 이 자세로)
    stop,
    playing: frame !== null,
    // 특수 모션 중에는 기본 모션(흔들기)을 멈춤
    idleClass: frame !== null ? '' : idle.className,
    idleStyle: frame !== null ? undefined : idle.style,
    onAnimationIteration: idle.onAnimationIteration,
  };
}
