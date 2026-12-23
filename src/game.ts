import { DIRECTIONS, FIRST_NIGHT, Maze, type Direction, type Tile } from './maze.ts';
import type { Random } from './random.ts';
import { Walker } from './walker.ts';

export const GRUB_POINTS = 10;
const KIWI_SPEED = 4.5; // tiles a second
const STOAT_SPEED = 3.8;

export type GameEvent = 'grub' | 'won';

/** The rules: eat every grub in the maze. The stoat only wanders for now, and does no harm. */
export class Game {
  readonly maze = new Maze(FIRST_NIGHT);
  readonly kiwi = new Walker(this.maze.kiwi);
  readonly stoat = new Walker(this.maze.stoat);
  score = 0;
  private readonly random: Random;
  private readonly left = new Map(this.maze.grubs.map((tile) => [this.key(tile), tile]));
  private wanted: Direction | undefined; // kept until there's a corner for it

  constructor (random: Random) {
    this.random = random;
  }

  get grubs (): Tile[] {
    return [...this.left.values()];
  }

  get won (): boolean {
    return this.left.size === 0;
  }

  /** Now if it can, and otherwise at the next corner that allows it */
  turn (direction: Direction): void {
    this.wanted = direction;
    const { kiwi } = this;
    if (kiwi.direction !== undefined && DIRECTIONS[kiwi.direction].opposite === direction) {
      kiwi.reverse();
    }
  }

  /** Time is in seconds, and only passes here */
  step (dt: number): GameEvent[] {
    const events: GameEvent[] = [];
    if (this.won) {
      return events;
    }
    this.kiwi.walk(KIWI_SPEED * dt, () => this.steer(), () => {
      if (this.left.delete(this.key(this.kiwi.tile))) {
        this.score += GRUB_POINTS;
        events.push(this.won ? 'won' : 'grub');
      }
    });
    this.stoat.walk(STOAT_SPEED * dt, () => this.wander(this.stoat));
    return events;
  }

  private steer (): Direction | undefined {
    const { tile, direction } = this.kiwi;
    return [this.wanted, direction].find((way) => way !== undefined && this.maze.canGo(tile, way));
  }

  /** Any way but back, unless there's no other */
  private wander ({ tile, direction }: Walker): Direction | undefined {
    const exits = this.maze.exits(tile);
    const onward = exits.filter((way) => direction === undefined || way !== DIRECTIONS[direction].opposite);
    const ways = onward.length > 0 ? onward : exits;
    return ways[Math.floor(this.random() * ways.length)];
  }

  private key ({ x, y }: Tile): number {
    return y * this.maze.width + x;
  }
}
