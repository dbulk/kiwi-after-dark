import type { Direction } from './maze.ts';

const KEYS: Partial<Record<string, Direction>> = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right'
};
const SWIPE = 18; // pixels

/** Takes a key's code, which is the same place on every keyboard */
export const keyDirection = (code: string): Direction | undefined => KEYS[code];

/** Turns a finger's movement into directions. One touch can make several, without lifting. */
export class Swipes {
  private start: { x: number, y: number } | undefined;

  begin (x: number, y: number): void {
    this.start = { x, y };
  }

  move (x: number, y: number): Direction | undefined {
    if (this.start === undefined) {
      return undefined;
    }
    const dx = x - this.start.x;
    const dy = y - this.start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) {
      return undefined;
    }
    this.start = { x, y };
    if (Math.abs(dx) > Math.abs(dy)) {
      return dx > 0 ? 'right' : 'left';
    }
    return dy > 0 ? 'down' : 'up';
  }

  end (): void {
    this.start = undefined;
  }
}
