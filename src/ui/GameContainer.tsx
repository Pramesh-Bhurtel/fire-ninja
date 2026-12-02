import type React from 'react';
import Phaser from 'phaser';
import { useEffect, useRef } from 'react';
import { createGame } from '../game/GameFactory';

export function GameContainer() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const game = createGame(containerRef.current);
    (window as unknown as { __phaserGame: Phaser.Game }).__phaserGame = game;

    const handleResize = () => {
      if (containerRef.current) {
        game.scale.resize(containerRef.current.clientWidth, containerRef.current.clientHeight);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        game.pause();
      } else {
        game.resume();
      }
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      game.destroy(true);
      delete (window as unknown as { __phaserGame?: Phaser.Game }).__phaserGame;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        position: 'fixed',
        top: 0,
        left: 0,
        background: 'var(--color-bg)',
        zIndex: 'var(--z-game)' as React.CSSProperties['zIndex'],
      }}
    />
  );
}
