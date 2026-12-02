import { useEffect, useState } from 'react';

const HOVER_IDS = [
  'bars',
  'ctrl',
  'albums',
  'browseBtn',
  'restart',
  'tools',
  'setb',
  'hide',
];

export function useIdleHud(): boolean {
  const [idle, setIdle] = useState(true);

  useEffect(() => {
    let timer: number | null = null;

    const inHotZone = (y: number) => y > window.innerHeight - 280 || y < 120;

    const scheduleHide = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(function check() {
        const hovering = HOVER_IDS.some((id) =>
          document.getElementById(id)?.matches(':hover'),
        );
        if (hovering) {
          timer = window.setTimeout(check, 1000);
        } else {
          setIdle(true);
        }
      }, 3000);
    };

    const wake = (e: PointerEvent) => {
      if (inHotZone(e.clientY)) {
        setIdle(false);
        scheduleHide();
      }
    };

    window.addEventListener('pointermove', wake);
    window.addEventListener('pointerdown', wake);

    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener('pointermove', wake);
      window.removeEventListener('pointerdown', wake);
    };
  }, []);

  return idle;
}
