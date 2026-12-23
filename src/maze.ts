export interface Tile { readonly x: number, readonly y: number }

export type Direction = 'up' | 'down' | 'left' | 'right';

export const DIRECTIONS: Readonly<Record<Direction, Tile & { readonly opposite: Direction }>> = {
  up: { x: 0, y: -1, opposite: 'down' },
  down: { x: 0, y: 1, opposite: 'up' },
  left: { x: -1, y: 0, opposite: 'right' },
  right: { x: 1, y: 0, opposite: 'left' }
};

/** # is bush, . is a path with a grub on it, and K and S are where the kiwi and the stoat start */
export const FIRST_NIGHT = `
###############
#......#.....S#
#.##.#.#.#.##.#
#.##.#...#.##.#
#....##.##....#
####.##.##.####
#.............#
#.##.##.##.##.#
#....#...#....#
#.##.#.#.#.##.#
#.##...#...##.#
#.##.#####.##.#
#......K......#
#.##.##.##.##.#
#.##.##.##.##.#
#.............#
###############`;

export class Maze {
  readonly width: number;
  readonly height: number;
  readonly grubs: readonly Tile[];
  readonly kiwi: Tile;
  readonly stoat: Tile;
  private readonly rows: readonly string[];

  constructor (map: string) {
    this.rows = map.trim().split('\n');
    this.width = this.rows[0].length;
    this.height = this.rows.length;
    this.grubs = this.find('.');
    [this.kiwi] = this.find('K');
    [this.stoat] = this.find('S');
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

  private find (mark: string): Tile[] {
    return this.rows.flatMap((row, y) => [...row].flatMap((at, x) => at === mark ? [{ x, y }] : []));
  }
}
