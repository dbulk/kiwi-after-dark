import { DIRECTIONS, type Direction, type Tile } from './maze.ts';

/** Something that goes along the paths, from the middle of one tile to the middle of the next */
export class Walker {
  /** Undefined while it stands still, which it only does in the middle of a tile */
  direction: Direction | undefined;
  /** The way it last went, which it still looks once it stops */
  heading: Direction = 'right';
  /** The side it last went to, for an animal with no pictures of its front and back */
  side: 'left' | 'right' = 'right';
  /** Tiles walked in all, for its steps */
  distance = 0;
  private from: Tile;
  private progress = 0; // to the next tile, from 0 to 1

  constructor (start: Tile) {
    this.from = start;
  }

  /** The tile it was last in the middle of */
  get tile (): Tile {
    return this.from;
  }

  get x (): number {
    return this.from.x + (this.direction === undefined ? 0 : DIRECTIONS[this.direction].x * this.progress);
  }

  get y (): number {
    return this.from.y + (this.direction === undefined ? 0 : DIRECTIONS[this.direction].y * this.progress);
  }

  /** Asks which way to go in the middle of each tile, once it has arrived there */
  walk (distance: number, choose: () => Direction | undefined, arrive: () => void = () => {}): void {
    let left = distance;
    while (left > 0) {
      if (this.progress === 0) {
        this.direction = choose();
      }
      if (this.direction === undefined) {
        return;
      }
      this.face(this.direction);
      const part = Math.min(left, 1 - this.progress);
      left -= part;
      this.distance += part;
      this.progress += part;
      if (this.progress >= 1) {
        this.from = this.next(this.direction);
        this.progress = 0;
        arrive();
      }
    }
  }

  /** Turns back at once, even between tiles */
  reverse (): void {
    if (this.direction !== undefined && this.progress > 0) {
      this.from = this.next(this.direction);
      this.progress = 1 - this.progress;
      this.direction = DIRECTIONS[this.direction].opposite;
    }
  }

  private next (direction: Direction): Tile {
    const { x, y } = DIRECTIONS[direction];
    return { x: this.from.x + x, y: this.from.y + y };
  }

  /** Goes on from the middle of another tile */
  jump (tile: Tile): void {
    this.from = tile;
    this.progress = 0;
  }

  /** Looks that way, without going */
  face (direction: Direction): void {
    this.heading = direction;
    if (direction === 'left' || direction === 'right') {
      this.side = direction;
    }
  }
}
