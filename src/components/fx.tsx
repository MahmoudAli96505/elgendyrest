import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type PointerEvent } from 'react';

/** Fade/slide content in when it first enters the viewport. */
export function Reveal({
  children,
  delay = 0,
  className = '',
  as: Tag = 'div',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: 'div' | 'section' | 'span';
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const style: CSSProperties = { transitionDelay: `${delay}ms` };
  return (
    // @ts-expect-error dynamic tag with ref
    <Tag ref={ref} style={style} className={`reveal ${shown ? 'reveal-shown' : ''} ${className}`}>
      {children}
    </Tag>
  );
}

/** Pointer-driven 3D tilt with a moving light sheen. Disabled for touch/reduced motion. */
export function useTilt<T extends HTMLElement>(max = 7) {
  const ref = useRef<T | null>(null);

  const onPointerMove = (e: PointerEvent<T>) => {
    const el = ref.current;
    if (!el || e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateX(${((0.5 - py) * max).toFixed(2)}deg) rotateY(${((px - 0.5) * max).toFixed(2)}deg) translateY(-5px)`;
    el.style.setProperty('--sheen-x', `${px * 100}%`);
    el.style.setProperty('--sheen-y', `${py * 100}%`);
  };

  const onPointerLeave = () => {
    const el = ref.current;
    if (el) el.style.transform = '';
  };

  return { ref, onPointerMove, onPointerLeave };
}
