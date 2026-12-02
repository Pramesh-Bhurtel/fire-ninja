import type React from 'react';
import { useEffect } from 'react';

export function SkillUnlockNotification({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 3000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      style={{
        position: 'fixed',
        top: 'var(--space-6)',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 'var(--z-toast)' as React.CSSProperties['zIndex'],
        background: 'rgba(255, 69, 0, 0.9)',
        color: 'var(--color-text)',
        borderRadius: 'var(--radius-full)',
        padding: 'var(--space-2) var(--space-6)',
        fontSize: 'var(--font-size-sm)',
        fontWeight: 700,
        animation: 'slideDown 0.3s ease',
        whiteSpace: 'nowrap',
      }}
    >
      <style>{`@keyframes slideDown { from { opacity: 0; transform: translateX(-50%) translateY(-20px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }`}</style>
      {message}
    </div>
  );
}
