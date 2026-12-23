export interface Tile { readonly x: number, readonly y: number }

export type Direction = 'up' | 'down' | 'left' | 'right';

export const DIRECTIONS: Readonly<Record<Direction, Tile & { readonly opposite: Direction }>> = {
  up: { x: 0, y: -1, opposite: 'down' },
  down: { x: 0, y: 1, opposite: 'up' },
  left: { x: -1, y: 0, opposite: 'right' },
  right: { x: 1, y: 0, opposite: 'left' }
};

/** # is bush, . is a path with a grub on it, T is a trap, K is where the kiwi starts, and 1 and 2 are where the predators do */
export const FIRST_NIGHT = `
#####################
#2.....#.....#.....1#
#.##.#.#.#.#.#.#.##.#
#....#.........#....#
#.##T#.#######.#.##.#
#.##.............##.#
#....##.##.##.##....#
#.##.#.........#.##.#
#.##.#.#######.#T##.#
#.........K.........#
#.##.##.##.##.##.##.#
#...................#
#####################`;

export class Maze {
  readonly width: number;
  readonly height: number;
  readonly grubs: readonly Tile[];
  readonly traps: readonly Tile[];
  readonly kiwi: Tile;
  /** Where each predator starts */
  readonly starts: readonly Tile[];
  private readonly rows: readonly string[];

  constructor (map: string) {
    this.rows = map.trim().split('\n');
    this.width = this.rows[0].length;
    this.height = this.rows.length;
    this.grubs = this.find('.');
    this.traps = this.find('T');
    [this.kiwi] = this.find('K');
    this.starts = ['1', '2'].flatMap((mark) => this.find(mark));
  }

  isOpen (x: number, y: number): boolean {
    return (this.rows[y]?.[x] ?? '#') !== '#';
  }

  canGo ({ x, y }: Tile, direction: Direction): boolean {
    const { x: dx, y: dy } = DIRECTIONS[direction];
    return this.isOpen(x + dx, y + dy);
  }

  exits (tile: Tile): Direction[] {
    return (Object.keys(DIRECTIONS) as Direction[]).filter((direction) => this.canGo(tile, direction));
  }

  /** Which way to set off for the shortest way there, if it's no more than so many tiles */
  wayTo (from: Tile, to: Tile, limit: number): Direction | undefined {
    const seen = new Set([from.y * this.width + from.x]);
    let edge: Array<Tile & { readonly first?: Direction }> = [from];
    for (let steps = 1; steps <= limit && edge.length > 0; steps++) {
      const next: typeof edge = [];
      for (const tile of edge) {
        for (const way of this.exits(tile)) {
          const x = tile.x + DIRECTIONS[way].x;
          const y = tile.y + DIRECTIONS[way].y;
          const first = tile.first ?? way;
          if (x === to.x && y === to.y) {
            return first;
          }
          if (!seen.has(y * this.width + x)) {
            seen.add(y * this.width + x);
            next.push({ x, y, first });
          }
        }
      }
      edge = next;
    }
    return undefined;
  }

  /** Which way it is in a straight line, with no bush between and no more than so many tiles off */
  look (from: Tile, to: Tile, limit: number): Direction | undefined {
    return (Object.keys(DIRECTIONS) as Direction[]).find((way) => {
      let { x, y } = from;
      for (let steps = 1; steps <= limit; steps++) {
        x += DIRECTIONS[way].x;
        y += DIRECTIONS[way].y;
        if (!this.isOpen(x, y)) {
          return false;
        }
        if (x === to.x && y === to.y) {
          return true;
        }
      }
      return false;
    });
  }

  /** Every tile of path */
  get paths (): Tile[] {
    return this.rows.flatMap((row, y) => [...row].flatMap((at, x) => at === '#' ? [] : [{ x, y }]));
  }

  private find (mark: string): Tile[] {
    return this.rows.flatMap((row, y) => [...row].flatMap((at, x) => at === mark ? [{ x, y }] : []));
  }
}
