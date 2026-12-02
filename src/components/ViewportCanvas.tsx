import type { RefObject } from 'react';

interface ViewportCanvasProps {
  viewportRef: RefObject<HTMLDivElement | null>;
}

export function ViewportCanvas({ viewportRef }: ViewportCanvasProps) {
  return <div className="viewport-canvas" ref={viewportRef} />;
}
