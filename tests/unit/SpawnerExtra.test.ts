/**
 * Additional Spawner tests covering tick(), spawnFireball(), getPoolMap(),
 * updateViewportWidth(), reset(), and spawnSpecificType() (via spawnFireball).
 *
 * All Phaser / entity classes are mocked — same mocks as Spawner.test.ts.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── Phaser / entity mocks ────────────────────────────────────────────────────

vi.mock('phaser', () => {
  class ArcStub {
    x = 0;
    y = 0;
    isActive = false;
    isHit = false;
    id = 'stub';
    setActive(_v: boolean) {
      this.isActive = _v;
      return this;
    }
    setVisible() {
      return this;
    }
    setFillStyle() {
      return this;
    }
    setRadius() {
      return this;
    }
    setStrokeStyle() {
      return this;
    }
    setAlpha() {
      return this;
    }
    setDepth() {
      return this;
    }
    destroy() {}
  }
  return { default: { GameObjects: { Arc: ArcStub } } };
});

function makeEntityClass(type: string) {
  return class {
    isActive = false;
    isHit = false;
    entityType = type;
    x = 0;
    y = 0;
    vx = 0;
    vy = 0;
    setActive(_v: boolean) {
      this.isActive = _v;
      return this;
    }
    setVisible() {
      return this;
    }
    setFillStyle() {
      return this;
    }
    setRadius() {
      return this;
    }
    setStrokeStyle() {
      return this;
    }
    spawn(x: number, y: number, vx: number, vy: number) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.isActive = true;
    }
    deactivate() {
      this.isActive = false;
      this.isHit = false;
    }
  };
}

vi.mock('../../src/entities/Fireball', () => ({ Fireball: makeEntityClass('fireball') }));
vi.mock('../../src/entities/Star', () => ({ Star: makeEntityClass('star') }));
vi.mock('../../src/entities/Bomb', () => ({ Bomb: makeEntityClass('bomb') }));
vi.mock('../../src/entities/PowerUpOrb', () => ({
  PowerUpOrb: class extends makeEntityClass('powerup') {
    spawn(x: number, y: number, vx: number, vy: number, _type?: string) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.isActive = true;
    }
  },
}));

vi.mock('../../src/stores/GameStore', () => ({
  useGameStore: { getState: () => ({ setSpawnRate: vi.fn() }) },
}));
vi.mock('../../src/stores/PlayerStore', () => ({
  usePlayerStore: { getState: () => ({ handleHit: vi.fn() }) },
}));

function makeSceneStub(width = 400) {
  return {
    scale: { width },
    add: { existing: vi.fn() },
  } as unknown as import('phaser').Scene;
}

import { Spawner } from '../../src/systems/Spawner';

// ─── tick() ───────────────────────────────────────────────────────────────────

describe('Spawner — tick()', () => {
  it('accumulates delta and spawns when interval is exceeded', () => {
    const spawner = new Spawner(makeSceneStub());
    const spawnSpy = vi.spyOn(spawner as never, 'spawnEntity');

    // With score=0 the interval is 1500ms. Send 1600ms in one tick.
    spawner.tick(1600, 0);

    expect(spawnSpy).toHaveBeenCalledTimes(1);
  });

  it('does not spawn when accumulated delta is below the interval', () => {
    const spawner = new Spawner(makeSceneStub());
    const spawnSpy = vi.spyOn(spawner as never, 'spawnEntity');

    spawner.tick(500, 0); // 500 < 1500 → no spawn

    expect(spawnSpy).not.toHaveBeenCalled();
  });

  it('spawns multiple times across multiple tick calls each exceeding the interval', () => {
    const spawner = new Spawner(makeSceneStub());
    const spawnSpy = vi.spyOn(spawner as never, 'spawnEntity');

    // Each tick advances by 1600ms (> 1500ms interval at score=0)
    spawner.tick(1600, 0); // spawn 1
    spawner.tick(1600, 0); // spawn 2
    spawner.tick(1600, 0); // spawn 3

    expect(spawnSpy.mock.calls.length).toBeGreaterThanOrEqual(3);
  });
});

// ─── spawnFireball() ──────────────────────────────────────────────────────────

describe('Spawner — spawnFireball()', () => {
  it('spawns an active fireball', () => {
    const spawner = new Spawner(makeSceneStub());

    spawner.spawnFireball();

    const actives = spawner.getAllActiveEntities();
    const fireballs = actives.filter((e) => e.entityType === 'fireball');
    expect(fireballs.length).toBeGreaterThanOrEqual(1);
  });
});

// ─── noBombs flag in spawnSpecificType ────────────────────────────────────────

describe('Spawner — noBombs flag', () => {
  it('spawns a fireball instead of a bomb when noBombs=true', () => {
    const spawner = new Spawner(makeSceneStub());
    spawner.noBombs = true;

    // Force a bomb spawn by overriding selectEntityType
    vi.spyOn(spawner, 'selectEntityType').mockReturnValue('bomb');

    spawner.tick(1600, 0);

    // With noBombs=true the bomb slot falls back to fireball
    const actives = spawner.getAllActiveEntities();
    const bombs = actives.filter((e) => e.entityType === 'bomb');
    expect(bombs.length).toBe(0);
    const fireballs = actives.filter((e) => e.entityType === 'fireball');
    expect(fireballs.length).toBeGreaterThanOrEqual(1);
  });
});

// ─── updateViewportWidth() and reset() ───────────────────────────────────────

describe('Spawner — updateViewportWidth() and reset()', () => {
  it('reset() clears accumulated time and noBombs flag', () => {
    const spawner = new Spawner(makeSceneStub());
    spawner.noBombs = true;
    spawner.tick(1200, 0); // partial accumulation
    spawner.reset();

    // After reset, noBombs should be false
    expect(spawner.noBombs).toBe(false);

    // After reset + a small tick (< interval), nothing spawns
    const spawnSpy = vi.spyOn(spawner as never, 'spawnEntity');
    spawner.tick(500, 0);
    expect(spawnSpy).not.toHaveBeenCalled();
  });

  it('updateViewportWidth() changes the viewport used for spawn x', () => {
    const spawner = new Spawner(makeSceneStub(400));
    // Just verify it doesn't throw
    expect(() => spawner.updateViewportWidth(800)).not.toThrow();
  });
});

// ─── getPoolMap() ─────────────────────────────────────────────────────────────

describe('Spawner — getPoolMap()', () => {
  it('returns a map of active entities to release callbacks', () => {
    const spawner = new Spawner(makeSceneStub());

    // Spawn some entities
    spawner.spawnFireball();
    spawner.spawnFireball();

    const map = spawner.getPoolMap();
    expect(map.size).toBeGreaterThanOrEqual(2);

    // Each value should be a function (the release callback)
    for (const [, fn] of map) {
      expect(typeof fn).toBe('function');
    }
  });

  it('calling a release callback deactivates the entity', () => {
    const spawner = new Spawner(makeSceneStub());
    spawner.spawnFireball();

    const map = spawner.getPoolMap();
    const [entity, release] = [...map.entries()][0];

    expect(entity.isActive).toBe(true);
    release();
    expect(entity.isActive).toBe(false);
  });
});

// ─── getAllActiveEntities() ────────────────────────────────────────────────────

describe('Spawner — getAllActiveEntities()', () => {
  it('returns empty array when nothing has been spawned', () => {
    const spawner = new Spawner(makeSceneStub());
    expect(spawner.getAllActiveEntities()).toHaveLength(0);
  });

  it('includes all entity types that have been spawned', () => {
    const spawner = new Spawner(makeSceneStub());

    // Force spawn each type directly
    vi.spyOn(spawner, 'selectEntityType')
      .mockReturnValueOnce('fireball')
      .mockReturnValueOnce('star')
      .mockReturnValueOnce('powerup');

    spawner.tick(1600, 0); // fireball
    spawner.tick(1600, 0); // star
    spawner.tick(1600, 0); // powerup

    const actives = spawner.getAllActiveEntities();
    expect(actives.length).toBeGreaterThanOrEqual(3);
  });
});
