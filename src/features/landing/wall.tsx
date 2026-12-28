import { useEffect, useRef } from 'react';

const LINES = [
  'Employee Ayesha Raza, identity card 35202-1234567-8, monthly salary PKR 950,000, reports to Usman Tariq',
  'Patient admitted 14 March, ward 6, allergic to penicillin, next of kin Bilal Ahmed, phone +92 300 1234567',
  'The parties agree that all pricing in Schedule B is confidential and may not be disclosed to any third party',
  'Account holder Sara Malik, branch 0142, balance PKR 2,418,000, card ending 6411, last visit 9 February',
  'Supplier quote for press line 3: PKR 4,750,000 including installation, valid until the end of the quarter',
  'Board minutes: the offer for the second site was discussed and will be answered before the end of April',
  'Exam results for student 231-0457: Calculus B+, Physics A-, Programming A, academic standing good',
  'Refund approved for order 88213, customer Hina Shah, hina.shah@acme.test, delivered to House 12, Street 4',
];

interface Word {
  x: number;
  y: number;
  width: number;
  text: string;
}

/** A wall of blacked-out records. Whatever the light touches can be read; the rest stays covered. */
export function Wall({ tint, className }: { tint: string; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tintRef = useRef(tint);
  const redrawRef = useRef<() => void>(undefined);

  useEffect(() => {
    tintRef.current = tint;
    redrawRef.current?.();
  }, [tint]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let words: Word[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = true;
    let pointer: { x: number; y: number } | null = null;
    const light = { x: 0, y: 0 };

    const layout = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.font = '13px "JetBrains Mono Variable", monospace';
      context.textBaseline = 'middle';
      words = [];
      for (let row = 0; row * 30 < height + 30; row++) {
        let x = -((row * 137) % 260);
        for (let i = row; x < width; i++) {
          for (const text of LINES[i % LINES.length].split(' ')) {
            const wordWidth = context.measureText(text).width;
            words.push({ x, y: row * 30 + 15, width: wordWidth, text });
            x += wordWidth + 9;
            if (x > width) break;
          }
          x += 26;
        }
      }
    };

    const draw = (time: number) => {
      const wander = {
        x: width * (0.5 + 0.42 * Math.sin(time / 3800)),
        y: height * (0.42 + 0.3 * Math.sin(time / 2600 + 1)),
      };
      const target = pointer ?? wander;
      light.x += (target.x - light.x) * (still ? 1 : 0.07);
      light.y += (target.y - light.y) * (still ? 1 : 0.07);
      const radius = Math.min(300, width * 0.42);
      context.clearRect(0, 0, width, height);
      for (const word of words) {
        const distance = Math.hypot(word.x + word.width / 2 - light.x, (word.y - light.y) * 1.25);
        const lit = Math.max(0, 1 - distance / radius);
        context.fillStyle = tintRef.current;
        if (lit < 0.55) {
          context.globalAlpha = 0.09 + lit * 0.45;
          context.fillRect(word.x, word.y - 8, word.width, 16);
        } else {
          context.globalAlpha = Math.min(1, (lit - 0.55) * 4 + 0.35);
          context.fillText(word.text, word.x, word.y);
        }
      }
      context.globalAlpha = 1;
    };

    const loop = (time: number) => {
      draw(time);
      frame = visible ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (still) draw(1500);
      else if (!frame) frame = requestAnimationFrame(loop);
    };
    redrawRef.current = () => still && draw(1500);

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const box = canvas.getBoundingClientRect();
      const inside = event.clientY >= box.top && event.clientY <= box.bottom;
      pointer = inside ? { x: event.clientX - box.left, y: event.clientY - box.top } : null;
    };
    const resize = new ResizeObserver(() => {
      layout();
      start();
    });
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    resize.observe(canvas);
    watch.observe(canvas);
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      window.removeEventListener('pointermove', onPointer);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
