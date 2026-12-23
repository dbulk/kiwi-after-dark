import { DIRECTIONS, Maze, type Direction, type Tile } from './maze.ts';
import type { Night } from './nights.ts';
import { createPredator, type Predator, type PredatorKind, type World } from './predators.ts';
import type { Random } from './random.ts';
import { Walker } from './walker.ts';

export const GRUB_POINTS = 10;
export const TRAP_POINTS = 200;
/** Reach is how many tiles of path away the predators that like it can smell it in a trap */
export const FOODS: Readonly<Record<'egg' | 'fish' | 'kiwifruit' | 'pie' | 'pavlova', { points: number, reach: number, likedBy: readonly PredatorKind[] }>> = {
  egg: { points: 100, reach: 12, likedBy: ['stoat'] },
  fish: { points: 100, reach: 12, likedBy: ['cat'] },
  kiwifruit: { points: 100, reach: 12, likedBy: ['possum'] },
  pie: { points: 100, reach: 12, likedBy: ['ferret'] },
  pavlova: { points: 500, reach: 30, likedBy: ['stoat', 'cat', 'possum', 'ferret'] }
};
const USUAL_FOOD: Readonly<Record<PredatorKind, FoodKind>> = { stoat: 'egg', cat: 'fish', possum: 'kiwifruit', ferret: 'pie' };
const PAVLOVA_CHANCE = 0.15;
const FIRST_FOOD = 3; // seconds
const NEXT_FOOD = 6; // after the last was used
const FOOD_EACH = 2; // pieces a night for each predator, or a player could leave the last grub and eat for ever
const FOOD_DISTANCE = 6; // tiles from the kiwi, at least
const LIVES = 3;
const KIWI_SPEED = 4.5; // tiles a second
const REACH = 0.6; // tiles between the kiwi and the predator that catches it
const FRIGHT_SECONDS = 1.5; // when nothing moves, after the kiwi is caught

export type GameEvent = 'grub' | 'armed' | 'trapped' | 'caught' | 'over' | 'won' | 'picked' | 'eaten' | 'spotted' | 'burrow';

export type FoodKind = keyof typeof FOODS;

export interface Food { readonly tile: Tile, readonly kind: FoodKind }

export interface Trap {
  readonly tile: Tile
  state: 'idle' | 'armed' | 'sprung'
  /** What's in an armed one */
  bait?: FoodKind | undefined
  /** Seconds before a sprung one is idle again */
  wait: number
}

/**
 * The rules, for one night: eat every grub in the maze, and keep away from the predators. The kiwi can carry one piece of food, to eat
 * for points or to put in a trap. That draws the predators that like it, and catches the first of them. Others walk through.
 */
export class Game {
  readonly maze: Maze;
  readonly traps: readonly Trap[];
  kiwi: Walker;
  readonly predators: readonly Predator[];
  /** Lying about for the kiwi to find */
  food: Food | undefined;
  carrying: FoodKind | undefined;
  /** What the kiwi was last caught by */
  caughtBy: PredatorKind | undefined;
  /** Seconds left of the fright of being caught */
  fright = 0;
  lives: number;
  score: number;
  private foodWait = FIRST_FOOD;
  private foodLeft: number; // still to turn up tonight
  private time = 0;
  private readonly scent = new Map<number, number>(); // when the kiwi was last on each tile
  private readonly random: Random;
  private readonly world: World;
  private readonly left: Map<number, Tile>;
  private readonly night: Night;
  private wanted: Direction | undefined; // kept until there's a corner for it

  /** The score and lives carry over from the night before */
  constructor (random: Random, night: Night, { score, lives }: { readonly score: number, readonly lives: number } = { score: 0, lives: LIVES }) {
    this.night = night;
    this.score = score;
    this.lives = lives;
    this.maze = new Maze(night.map);
    this.traps = this.maze.traps.map((tile) => ({ tile, state: 'idle', wait: 0 }));
    this.kiwi = new Walker(this.maze.kiwi);
    this.predators = night.predators.map((kind, i) => createPredator(kind, this.startFor(i), night));
    this.foodLeft = night.predators.length * FOOD_EACH;
    this.left = new Map(this.maze.grubs.map((tile) => [this.key(tile), tile]));
    this.random = random;
    this.world = {
      maze: this.maze,
      kiwi: () => this.kiwi,
      random,
      scentAge: (tile) => this.time - (this.scent.get(this.key(tile)) ?? -Infinity),
      lure: (kind, tile) => this.lure(kind, tile)
    };
  }

  get grubs (): Tile[] {
    return [...this.left.values()];
  }

  get won (): boolean {
    return this.left.size === 0;
  }

  get over (): boolean {
    return this.won || this.lives === 0;
  }

  /** Now if it can, and otherwise at the next corner that allows it */
  turn (direction: Direction): void {
    this.wanted = direction;
    const { kiwi } = this;
    if (this.fright === 0 && kiwi.direction !== undefined && DIRECTIONS[kiwi.direction].opposite === direction) {
      kiwi.reverse();
    }
  }

  eat (): GameEvent[] {
    if (this.carrying === undefined || this.fright > 0 || this.over) {
      return [];
    }
    this.score += FOODS[this.carrying].points;
    this.carrying = undefined;
    return ['eaten'];
  }

  /** Time is in seconds, and only passes here */
  step (dt: number): GameEvent[] {
    const events: GameEvent[] = [];
    if (this.over) {
      return events;
    }
    if (this.fright > 0) {
      this.fright = Math.max(0, this.fright - dt);
      return events;
    }
    this.time += dt;
    this.resetTraps(dt);
    this.placeFood(dt);
    this.kiwi.walk(KIWI_SPEED * dt, () => this.steer(), () => { this.arrive(events); });
    this.scent.set(this.key({ x: Math.round(this.kiwi.x), y: Math.round(this.kiwi.y) }), this.time);
    for (const predator of this.predators) {
      const { alert } = predator;
      predator.step(dt, this.world, (tile) => { this.spring(predator, tile, events); });
      if (predator.kind === 'cat' && predator.alert && !alert) {
        events.push('spotted');
      }
    }
    const catcher = this.predators.find(({ walker }) => walker !== undefined &&
      Math.hypot(walker.x - this.kiwi.x, walker.y - this.kiwi.y) < REACH);
    if (!this.won && catcher !== undefined) {
      this.caughtBy = catcher.kind;
      this.lives--;
      events.push(this.lives === 0 ? 'over' : 'caught');
      if (this.lives > 0) {
        this.startAgain();
      }
    }
    return events;
  }

  /** A second one of a kind starts where another kind does, as far round the list from its twin as it can be */
  private startFor (index: number): Tile {
    const { starts } = this.maze;
    return starts[index < starts.length ? index : (index + starts.length / 2) % starts.length];
  }

  private arrive (events: GameEvent[]): void {
    const { tile } = this.kiwi;
    if (this.isBurrow(tile)) {
      const other = this.maze.burrows.find((burrow) => !same(burrow, tile)) ?? tile;
      this.kiwi.jump(other);
      [this.wanted] = this.maze.exits(other); // the same way it went in, as they're on opposite edges
      events.push('burrow');
      return;
    }
    if (this.left.delete(this.key(tile))) {
      this.score += GRUB_POINTS;
      events.push(this.won ? 'won' : 'grub');
    }
    if (this.food !== undefined && this.carrying === undefined && same(this.food.tile, tile)) {
      this.carrying = this.food.kind;
      this.food = undefined;
      events.push('picked');
    }
    const trap = this.trapAt(tile);
    if (trap?.state === 'idle' && this.carrying !== undefined) {
      trap.state = 'armed';
      trap.bait = this.carrying;
      this.carrying = undefined;
      events.push('armed');
    }
  }

  private spring (predator: Predator, tile: Tile, events: GameEvent[]): void {
    const trap = this.trapAt(tile);
    if (trap?.bait !== undefined && FOODS[trap.bait].likedBy.includes(predator.kind)) {
      trap.state = 'sprung';
      trap.bait = undefined;
      trap.wait = this.night.trapSeconds;
      predator.trap();
      this.score += TRAP_POINTS;
      events.push('trapped');
    }
  }

  private lure (kind: PredatorKind, tile: Tile): Direction | undefined {
    for (const { bait, tile: at } of this.traps) {
      if (bait !== undefined && FOODS[bait].likedBy.includes(kind)) {
        const way = this.maze.wayTo(tile, at, FOODS[bait].reach);
        if (way !== undefined) {
          return way;
        }
      }
    }
    return undefined;
  }

  /** One at a time, and not while the kiwi has the last */
  private placeFood (dt: number): void {
    if (this.food !== undefined || this.carrying !== undefined) {
      this.foodWait = NEXT_FOOD;
      return;
    }
    this.foodWait -= dt;
    if (this.foodWait <= 0 && this.foodLeft > 0) {
      this.foodLeft--;
      const { kiwi } = this;
      const spots = this.maze.paths.filter((tile) => this.trapAt(tile) === undefined &&
        Math.abs(tile.x - kiwi.x) + Math.abs(tile.y - kiwi.y) >= FOOD_DISTANCE);
      const tile = spots[Math.floor(this.random() * spots.length)];
      const usual = USUAL_FOOD[this.predators[Math.floor(this.random() * this.predators.length)].kind];
      this.food = { tile, kind: this.random() < PAVLOVA_CHANCE ? 'pavlova' : usual };
    }
  }

  private resetTraps (dt: number): void {
    for (const trap of this.traps) {
      if (trap.state === 'sprung') {
        trap.wait -= dt;
        if (trap.wait <= 0) {
          trap.state = 'idle';
        }
      }
    }
  }

  /** Back to where they began, with the grubs, traps and food as they are */
  private startAgain (): void {
    this.kiwi = new Walker(this.maze.kiwi);
    this.predators.forEach((predator) => { predator.startAgain(); });
    this.scent.clear();
    this.wanted = undefined;
    this.fright = FRIGHT_SECONDS;
  }

  private steer (): Direction | undefined {
    const { tile, direction } = this.kiwi;
    return [this.wanted, direction].find((way) => way !== undefined &&
      (this.maze.canGo(tile, way) || this.isBurrow({ x: tile.x + DIRECTIONS[way].x, y: tile.y + DIRECTIONS[way].y })));
  }

  private isBurrow (tile: Tile): boolean {
    return this.maze.burrows.some((burrow) => same(burrow, tile));
  }

  private trapAt (tile: Tile): Trap | undefined {
    return this.traps.find((trap) => same(trap.tile, tile));
  }

  private key ({ x, y }: Tile): number {
    return y * this.maze.width + x;
  }
}

const same = (a: Tile, b: Tile): boolean => a.x === b.x && a.y === b.y;
