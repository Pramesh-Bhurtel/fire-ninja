import { Entity } from '../entities/Entity';

export class ObjectPool<T extends Entity> {
  private pool: T[] = [];
  private nextIndex = 0;
  private readonly expandBy: number;

  constructor(
    private readonly factory: () => T,
    initialSize = 20,
    expandBy = 10
  ) {
    this.expandBy = expandBy;
    for (let i = 0; i < initialSize; i++) {
      this.pool.push(this.factory());
    }
  }

  /**
   * Acquire an inactive entity from the pool.
   * Uses circular scanning for O(1) amortized performance.
   * Expands the pool by `expandBy` if all instances are active.
   */
  acquire(): T {
    const start = this.nextIndex;
    do {
      const entity = this.pool[this.nextIndex];
      this.nextIndex = (this.nextIndex + 1) % this.pool.length;
      if (!entity.isActive) {
        return entity;
      }
    } while (this.nextIndex !== start);

    // Pool exhausted — expand and retry
    this.expand();
    return this.acquire();
  }

  /**
   * Return an entity to the pool (deactivates it).
   */
  release(entity: T): void {
    entity.deactivate();
  }

  /**
   * Expand the pool by `expandBy` new instances.
   */
  private expand(): void {
    for (let i = 0; i < this.expandBy; i++) {
      this.pool.push(this.factory());
    }
  }

  /** Returns all currently active entities. */
  getActive(): T[] {
    return this.pool.filter((e) => e.isActive);
  }

  /** Returns pool size (for debugging). */
  get size(): number {
    return this.pool.length;
  }
}
