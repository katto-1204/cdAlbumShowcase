import { useEffect, useRef } from 'react';
import type { ImageSource } from '../types/showcase';

interface CoverThumbCanvasProps {
  image?: ImageSource;
  size: number;
  version: number;
}

export function CoverThumbCanvas({ image, size, version }: CoverThumbCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(image, 0, 0, size, size);
  }, [image, size, version]);

  return <canvas ref={canvasRef} width={size} height={size} />;
}
