import { useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

const CIPHER_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#@%&*+';
const DURATION_MS = 300;

export interface DecryptTextProps {
  text: string;
  isLive?: boolean;
  replayKey?: number;
  className?: string;
}

function scrambleText(target: string, resolvedCount: number, step: number): string {
  let out = '';
  for (let i = 0; i < target.length; i += 1) {
    const ch = target[i] ?? '';
    if (i < resolvedCount || /\s/.test(ch)) {
      out += ch;
    } else {
      const idx = (i * 17 + step * 31 + ch.charCodeAt(0)) % CIPHER_GLYPHS.length;
      out += CIPHER_GLYPHS[idx] ?? '#';
    }
  }
  return out;
}

export function DecryptText({ text, isLive = false, replayKey = 0, className }: DecryptTextProps) {
  const shouldReduceMotion = useReducedMotion();
  const shouldAnimate = isLive && !shouldReduceMotion;
  const activeKey = `${text}:${String(replayKey)}`;

  const [frame, setFrame] = useState<{ key: string; value: string; done: boolean }>({
    key: activeKey,
    value: shouldAnimate ? scrambleText(text, 0, replayKey) : text,
    done: !shouldAnimate,
  });

  useEffect(() => {
    if (!shouldAnimate) {
      return;
    }

    let rafId = 0;
    let step = replayKey + 1;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / DURATION_MS);
      const resolvedCount = Math.floor(progress * text.length);

      if (progress >= 1) {
        setFrame({ key: activeKey, value: text, done: true });
        return;
      }

      step += 1;
      setFrame({ key: activeKey, value: scrambleText(text, resolvedCount, step), done: false });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [activeKey, replayKey, shouldAnimate, text]);

  if (!shouldAnimate || (frame.key === activeKey && frame.done)) {
    return <span className={className}>{text}</span>;
  }

  const visible = frame.key === activeKey ? frame.value : scrambleText(text, 0, replayKey);

  return (
    <span className={cn('relative inline', className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{visible}</span>
    </span>
  );
}
