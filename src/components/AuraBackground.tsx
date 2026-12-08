import type { ReactNode } from 'react';

export function AuraBackground({ children }: { children: ReactNode }) {
  return (
    <div className="aura-bg">
      <div className="aura-layer-1" aria-hidden="true" />
      <div className="aura-layer-2" aria-hidden="true" />
      <div className="aura-content">
        {children}
      </div>
    </div>
  );
}
