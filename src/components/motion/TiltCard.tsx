import { useRef, useState, type ReactNode } from 'react';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}

/**
 * Lightweight GPU-accelerated 3D perspective tilt card with radial specular sheen.
 * Automatically stays flat on touch devices or reduced-motion preferences.
 */
export function TiltCard({ children, className = '', maxTilt = 5.5 }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState('');
  const [sheen, setSheen] = useState('');

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    const rx = (0.5 - py) * maxTilt * 2;
    const ry = (px - 0.5) * maxTilt * 2;

    setTransform(`perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`);
    setSheen(
      `radial-gradient(280px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(20, 184, 166, 0.12), transparent 62%)`
    );
  };

  const handleLeave = () => {
    setTransform('');
  };

  return (
    <div
      ref={ref}
      className={`tilt-surface ${className}`}
      style={{ transform }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div className="tilt-sheen" style={{ background: sheen }} aria-hidden="true" />
      {children}
    </div>
  );
}
