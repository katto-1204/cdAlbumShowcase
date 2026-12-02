import type { RefObject } from 'react';

interface LetterboxAndFxProps {
  fxRef: RefObject<HTMLDivElement | null>;
}

export function LetterboxAndFx({ fxRef }: LetterboxAndFxProps) {
  return (
    <>
      <div id="fx" ref={fxRef} />
      <div className="lb top" />
      <div className="lb bot" />
    </>
  );
}
