import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_COVERS } from '../data/defaultCovers';
import { ShowcaseEngine } from '../engine/ShowcaseEngine';
import type { ShowcaseState } from '../types/showcase';

const INITIAL_STATE: ShowcaseState = {
  ready: false,
  mode: 'show',
  inIntro: true,
  introKey: 1,
  sceneIndex: 0,
  totalScenes: 25,
  groupSceneCount: 13,
  paused: false,
  sceneNumberLabel: '',
  sceneTitle: 'Album Showcase',
  sceneSubtitle: '',
  infoKey: 1,
  infoFadedOut: false,
  muted: false,
  whooshName: 'Shuffle',
  recording: false,
  recordLabel: '● Rec',
  browseSelected: -1,
  watermarkText: 'KATTOJSX',
  watermarkVisible: true,
  coversVersion: 0,
};

export function useShowcase() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const fxRef = useRef<HTMLDivElement | null>(null);
  const progressFillsRef = useRef<Record<number, HTMLElement | null>>({});
  const engineRef = useRef<ShowcaseEngine | null>(null);

  const [state, setState] = useState<ShowcaseState>(INITIAL_STATE);

  const setProgressFillRef = useCallback(
    (sceneIdx: number, el: HTMLElement | null) => {
      progressFillsRef.current[sceneIdx] = el;
    },
    [],
  );

  useEffect(() => {
    const container = viewportRef.current;
    if (!container) return;

    const engine = new ShowcaseEngine(container, DEFAULT_COVERS, {
      onStateChange: (nextState) => {
        setState(nextState);
        // Reset past/future progress bars when scene index changes
        Object.entries(progressFillsRef.current).forEach(([key, el]) => {
          if (!el) return;
          const k = Number(key);
          if (k < nextState.sceneIndex) el.style.width = '100%';
          else if (k > nextState.sceneIndex) el.style.width = '0%';
          else if (nextState.sceneIndex === 0) el.style.width = '0%';
        });
      },
      onProgressUpdate: (sceneIdx, pct) => {
        const el = progressFillsRef.current[sceneIdx];
        if (el) el.style.width = `${pct.toFixed(1)}%`;
      },
      getFxElement: () => fxRef.current,
    });

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return {
    viewportRef,
    fxRef,
    engine: engineRef.current,
    engineRef,
    state,
    setProgressFillRef,
  };
}
