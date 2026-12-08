import { useEffect, useState } from 'react';
import { avatarTone, easeOutCubic, formatCount, initials } from '../uiHelpers';
import { CollegeLogo } from './CollegeLogo';
import { Icon } from './Icon';

export interface ToastMsg {
  id: number;
  type: 'success' | 'error' | 'warn' | 'info';
  text: string;
}

export function CountUp({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { setDisplay(value); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 480);
      setDisplay(Math.round(value * easeOutCubic(p)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className="tabular-nums">{formatCount(display)}</span>;
}

export function AvatarBadge({ name }: { name: string }) {
  return <span className={`avatar-circle ${avatarTone(name)}`} aria-hidden="true">{initials(name)}</span>;
}

export function ToastStack({
  toasts,
  onDismiss
}: {
  toasts: ToastMsg[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => {
        const iconName = t.type === 'success' ? 'check-circle' : t.type === 'error' ? 'x-circle' : t.type === 'warn' ? 'alert-triangle' : 'info';
        return (
          <div key={t.id} className={`toast-item toast-${t.type}`} onClick={() => onDismiss(t.id)}>
            <Icon name={iconName} size={18} />
            <span>{t.text}</span>
          </div>
        );
      })}
    </div>
  );
}

export function ConfettiBurst({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="confetti-layer" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => <span key={i} className="confetti-dot" />)}
    </div>
  );
}

export function BootSplash({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="boot-splash" aria-hidden="true">
      <div className="brand">
        <CollegeLogo size={54} />
        <div>
          <div className="elsa-title">ELSA</div>
          <p className="elsa-sub">Emergency Leave Staff Allocation</p>
        </div>
      </div>
    </div>
  );
}
