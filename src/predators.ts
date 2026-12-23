import { DIRECTIONS, type Direction, type Maze, type Tile } from './maze.ts';
import type { Difficulty } from './nights.ts';
import type { Random } from './random.ts';
import { Walker } from './walker.ts';

const CLEAR = 6; // tiles between the kiwi and where it comes in, at least
const FASTER = 0.1; // for each one trapped before
const MOST_FASTER = 0.7;

export type PredatorKind = 'stoat' | 'cat' | 'possum' | 'ferret';

/** What a predator can sense, and where it can go */
export interface World {
  readonly maze: Maze
  readonly kiwi: () => Walker // a new one each time it's caught
  readonly random: Random
  /** Seconds since the kiwi was on a tile */
  scentAge: (tile: Tile) => number
  /** The way to a trap baited with something it likes, if it can smell one */
  lure: (kind: PredatorKind, tile: Tile) => Direction | undefined
}

/** Speeds are in tiles a second */
export abstract class Predator {
  abstract readonly kind: PredatorKind;
  /** Undefined from when it's trapped until the next one comes */
  walker: Walker | undefined;
  /** Whether it has noticed the kiwi */
  alert = false;
  /** How far down it's crouching, from 0 to 1 */
  low = 0;
  private trapped = 0; // so far
  private away = 0; // seconds until the next one
  private readonly start: Tile;
  protected readonly difficulty: Difficulty;

  constructor (start: Tile, difficulty: Difficulty) {
    this.start = start;
    this.difficulty = difficulty;
    this.walker = new Walker(start);
  }

  step (dt: number, world: World, arrive: (tile: Tile) => void): void {
    const { walker, start } = this;
    if (walker !== undefined) {
      this.move(walker, dt, world, () => { arrive(walker.tile); });
      return;
    }
    this.away -= dt;
    const { x, y } = world.kiwi();
    if (this.away <= 0 && Math.abs(x - start.x) + Math.abs(y - start.y) >= CLEAR) {
      this.walker = new Walker(start);
    }
  }

  trap (): void {
    this.calm();
    this.walker = undefined;
    this.trapped++;
    this.away = this.difficulty.awaySeconds;
  }

  /** Back to where it began, unless it's trapped */
  startAgain (): void {
    this.calm();
    this.walker &&= new Walker(this.start);
  }

  protected abstract move (walker: Walker, dt: number, world: World, arrive: () => void): void;

  protected calm (): void {
    this.alert = false;
    this.low = 0;
  }

  protected get faster (): number {
    return Math.min(MOST_FASTER, this.difficulty.faster + this.trapped * FASTER);
  }
}

const MOST_ON_TRAIL = 4.4; // slower than the kiwi, or it could never be shaken off

/** Follows the kiwi's trail, until it fades */
export class Stoat extends Predator {
  readonly kind = 'stoat';

  protected move (walker: Walker, dt: number, world: World, arrive: () => void): void {
    walker.walk((this.alert ? Math.min(MOST_ON_TRAIL, 4.1 + this.faster) : 3.4) * dt, () => {
      const lure = world.lure(this.kind, walker.tile); // better than any trail
      const trail = lure === undefined ? follow(world, walker.tile, this.difficulty.scentSeconds) : undefined;
      this.alert = trail !== undefined;
      return lure ?? trail ?? wander(world, walker);
    }, arrive);
  }
}

/** Towards the freshest scent, if any is fresher than here */
function follow ({ maze, scentAge }: World, tile: Tile, oldest: number): Direction | undefined {
  let best: Direction | undefined;
  let freshest = Math.min(oldest, scentAge(tile));
  for (const way of maze.exits(tile)) {
    const age = scentAge({ x: tile.x + DIRECTIONS[way].x, y: tile.y + DIRECTIONS[way].y });
    if (age < freshest) {
      freshest = age;
      best = way;
    }
  }
  return best;
}

const PROWL_TILES = 6; // between places to lie in wait
const SPRINT_TILES = 11;
const LURK_SECONDS = 4;
const CROUCH_SECONDS = 0.7; // the kiwi's warning
const CROUCHING = 4; // from standing to flat, in a second

/** Lies in wait, and sprints when it sees the kiwi down a path. It only runs straight, and then has to rest. */
export class Cat extends Predator {
  readonly kind = 'cat';
  mood: 'prowl' | 'lurk' | 'crouch' | 'sprint' | 'rest' = 'prowl';
  private left = PROWL_TILES; // of the mood: tiles if it's moving, or seconds
  private way: Direction = 'right'; // to sprint

  protected move (walker: Walker, dt: number, world: World, arrive: () => void): void {
    const lying = this.mood === 'lurk' || this.mood === 'crouch';
    this.low = Math.min(1, Math.max(0, this.low + (lying ? dt : -dt) * CROUCHING));
    if (this.mood === 'prowl') {
      walker.walk(2.8 * dt, () => this.prowl(walker, world), arrive);
    } else if (this.mood === 'sprint') {
      walker.walk((7 + this.faster) * dt, () => {
        if (this.left > 0 && world.maze.canGo(walker.tile, this.way)) {
          this.left--;
          return this.way;
        }
        this.become('rest', this.difficulty.restSeconds);
        return undefined;
      }, arrive);
    } else {
      this.left -= dt;
      if (this.mood === 'lurk' && world.lure(this.kind, walker.tile) !== undefined) {
        this.become('prowl', PROWL_TILES);
      } else if (this.mood === 'lurk' && this.spot(walker, world)) {
        // it's crouching now
      } else if (this.left <= 0) {
        if (this.mood === 'crouch') {
          this.become('sprint', SPRINT_TILES);
        } else {
          this.become('prowl', PROWL_TILES);
        }
      }
    }
  }

  protected override calm (): void {
    super.calm();
    this.become('prowl', PROWL_TILES);
  }

  private prowl (walker: Walker, world: World): Direction | undefined {
    const lure = world.lure(this.kind, walker.tile);
    if (lure !== undefined) {
      return lure;
    }
    if (this.spot(walker, world)) {
      return undefined;
    }
    if (this.left <= 0) {
      this.become('lurk', LURK_SECONDS);
      return undefined;
    }
    this.left--;
    return wander(world, walker);
  }

  /** Crouches, if it can see the kiwi */
  private spot (walker: Walker, { maze, kiwi }: World): boolean {
    const { x, y } = kiwi();
    const way = maze.look(walker.tile, { x: Math.round(x), y: Math.round(y) }, this.difficulty.sight);
    if (way === undefined) {
      return false;
    }
    this.way = way;
    walker.face(way);
    this.become('crouch', CROUCH_SECONDS);
    return true;
  }

  private become (mood: Cat['mood'], left: number): void {
    this.mood = mood;
    this.left = left;
    this.alert = mood === 'crouch' || mood === 'sprint';
  }
}

/** Wanders, slowly, and pays the kiwi no attention */
export class Possum extends Predator {
  readonly kind = 'possum';

  protected move (walker: Walker, dt: number, world: World, arrive: () => void): void {
    walker.walk((2 + this.faster) * dt, () => world.lure(this.kind, walker.tile) ?? wander(world, walker), arrive);
  }
}

/** Patrols: picks a place in the maze, goes straight there, and picks another */
export class Ferret extends Predator {
  readonly kind = 'ferret';
  private goal: Tile | undefined;

  protected move (walker: Walker, dt: number, world: World, arrive: () => void): void {
    walker.walk((3.6 + this.faster) * dt, () => world.lure(this.kind, walker.tile) ?? this.patrol(walker, world), arrive);
  }

  protected override calm (): void {
    super.calm();
    this.goal = undefined;
  }

  private patrol (walker: Walker, world: World): Direction | undefined {
    const { maze, random } = world;
    const { tile } = walker;
    if (this.goal === undefined || (this.goal.x === tile.x && this.goal.y === tile.y)) {
      const places = maze.paths.filter(({ x, y }) => x !== tile.x || y !== tile.y);
      this.goal = places[Math.floor(random() * places.length)];
    }
    return maze.wayTo(tile, this.goal, Infinity) ?? wander(world, walker);
  }
}

const PREDATORS = { stoat: Stoat, cat: Cat, possum: Possum, ferret: Ferret };

export function createPredator (kind: PredatorKind, start: Tile, difficulty: Difficulty): Predator {
  return new PREDATORS[kind](start, difficulty);
}

/** Any way but back, unless there's no other */
function wander ({ maze, random }: World, { tile, direction }: Walker): Direction | undefined {
  const exits = maze.exits(tile);
  const onward = exits.filter((way) => direction === undefined || way !== DIRECTIONS[direction].opposite);
  const ways = onward.length > 0 ? onward : exits;
  return ways[Math.floor(random() * ways.length)];
}
