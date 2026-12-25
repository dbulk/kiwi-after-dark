import burrow from './assets/burrow.png';
import catCrouch from './assets/cat-crouch.png';
import catCrouchDown from './assets/cat-crouch-down.png';
import catCrouchUp from './assets/cat-crouch-up.png';
import catDown from './assets/cat-down.png';
import catUp from './assets/cat-up.png';
import catWalk from './assets/cat-walk.png';
import egg from './assets/egg.png';
import ferretDown from './assets/ferret-down.png';
import ferretUp from './assets/ferret-up.png';
import ferretWalk from './assets/ferret-walk.png';
import fish from './assets/fish.png';
import grub from './assets/grub.png';
import kiwiDown from './assets/kiwi-down.png';
import kiwiStill from './assets/kiwi-peck.png';
import kiwiUp from './assets/kiwi-up.png';
import kiwiWalk from './assets/kiwi-walk.png';
import kiwifruit from './assets/kiwifruit.png';
import pavlova from './assets/pavlova.png';
import pie from './assets/pie.png';
import possumDown from './assets/possum-down.png';
import possumUp from './assets/possum-up.png';
import possumWalk from './assets/possum-walk.png';
import stoatDown from './assets/stoat-down.png';
import stoatUp from './assets/stoat-up.png';
import stoatWalk from './assets/stoat-walk.png';
import trap from './assets/trap.png';
import { drawBush } from './bush.ts';
import type { Game, Trap } from './game.ts';
import { TURNED, type Direction, type Maze, type Tile } from './maze.ts';
import { MAPS } from './nights.ts';
import type { Predator } from './predators.ts';
import type { Walker } from './walker.ts';

// In canvas pixels. Pictures are drawn at exactly twice their size, or once for small ones, to keep their pixels even.
const TILE = 84;
const SCALE = 2;
const FRAME = 64; // each frame of an animal's sheet, before scaling
const FRAMES = 8; // two steps, one with each side
const STEP_FRAMES = FRAMES / 2;
const TRAP_FRAMES: readonly Trap['state'][] = ['idle', 'armed', 'sprung'];
const TRAP_DOOR = { x: 10, y: 12 }; // the middle of its opening, from the middle of the picture
const CROUCH_FRAMES = 6;
const CAT_LIFT = 11; // its feet are that much lower in its pictures than the others' are
const BLINK = 0.15; // seconds
const STEPS = 3.6; // frames for each tile walked

/** An animal's pictures. Without its own for up and down, it goes sideways. */
interface Sheets {
  readonly side: HTMLImageElement
  readonly up?: HTMLImageElement
  readonly down?: HTMLImageElement
  /**
   * For front and back views drawn at a slight angle. They're mirrored on every other step, so that it weaves as it
   * runs. These are the columns down the middle of its body, which stay in place.
   */
  readonly weave?: { readonly up: number, readonly down: number }
  /** How far to raise them, in their own pixels */
  readonly lift?: number
  /** Its first frame is for standing sideways */
  readonly still?: HTMLImageElement
}

/** What there is to draw of a walker */
interface Shown extends Tile {
  readonly distance: number
  readonly direction: Direction | undefined
  readonly heading: Direction
  readonly side: 'left' | 'right'
}

function load (url: string): HTMLImageElement {
  const image = new Image();
  image.src = url;
  return image;
}

function context2d (canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('This browser has no 2D canvas');
  }
  return context;
}

export type Sprites = Renderer['sprites'];

export class Renderer {
  readonly canvas = document.createElement('canvas');
  /** Once every picture has loaded, or failed to. Until then they're left out. */
  readonly loaded: Promise<unknown>;
  private readonly context = context2d(this.canvas);
  readonly sprites = {
    burrow: load(burrow),
    catCrouch: load(catCrouch),
    catCrouchDown: load(catCrouchDown),
    catCrouchUp: load(catCrouchUp),
    catDown: load(catDown),
    catUp: load(catUp),
    catWalk: load(catWalk),
    egg: load(egg),
    ferretDown: load(ferretDown),
    ferretUp: load(ferretUp),
    ferretWalk: load(ferretWalk),
    fish: load(fish),
    grub: load(grub),
    kiwiDown: load(kiwiDown),
    kiwiStill: load(kiwiStill),
    kiwiUp: load(kiwiUp),
    kiwiWalk: load(kiwiWalk),
    kiwifruit: load(kiwifruit),
    pavlova: load(pavlova),
    pie: load(pie),
    possumDown: load(possumDown),
    possumUp: load(possumUp),
    possumWalk: load(possumWalk),
    stoatDown: load(stoatDown),
    stoatUp: load(stoatUp),
    stoatWalk: load(stoatWalk),
    trap: load(trap)
  };
  /** Whether across and down are swapped, for a box that's taller than wide */
  turned = false;
  private maze: Maze | undefined;
  private drawnTurned = false; // how the ground was drawn
  private ground: HTMLCanvasElement | undefined; // the maze, drawn once
  private detail = 1; // times over that it's drawn, a whole number to keep the pixels even

  constructor () {
    this.loaded = Promise.allSettled(Object.values(this.sprites).map((image) => image.decode()));
  }

  /** The night is for the look of the bush, counted from 1 */
  draw (game: Game, night: number): void {
    const { canvas, context, sprites } = this;
    if (this.ground === undefined || this.maze !== game.maze || this.drawnTurned !== this.turned) {
      this.maze = game.maze;
      this.drawnTurned = this.turned;
      this.ground = drawGround(this.turned ? game.maze.turned : game.maze, night);
    }
    const { width, height } = this.ground;
    this.detail = canvas.clientWidth * window.devicePixelRatio > width ? 2 : 1; // shown larger than it is
    if (canvas.width !== width * this.detail || canvas.height !== height * this.detail) {
      canvas.width = width * this.detail;
      canvas.height = height * this.detail;
    }
    context.setTransform(this.detail, 0, 0, this.detail, 0, 0);
    context.imageSmoothingEnabled = false;
    context.drawImage(this.ground, 0, 0);
    for (const { x, y } of game.maze.burrows.map(this.place)) {
      this.drawFrame(sprites.burrow, 0, 32, x, y);
    }
    for (const { x, y } of game.grubs.map(this.place)) {
      this.drawFrame(sprites.grub, 0, 16, x, y);
    }
    for (const { tile: at, state, bait } of game.traps) {
      const tile = this.place(at);
      this.drawFrame(sprites.trap, TRAP_FRAMES.indexOf(state), 32, tile.x, tile.y);
      if (bait !== undefined) {
        this.drawFrame(sprites[bait], 0, 32, tile.x + TRAP_DOOR.x / TILE, tile.y + TRAP_DOOR.y / TILE, { scale: 1 });
      }
    }
    if (game.food !== undefined) {
      const { x, y } = this.place(game.food.tile);
      this.drawFrame(sprites[game.food.kind], 0, 32, x, y);
    }
    for (const predator of game.predators) {
      this.drawPredator(predator);
    }
    const { fright, carrying } = game;
    const kiwi = this.view(game.kiwi);
    if (Math.floor(fright / BLINK) % 2 === 0) {
      this.drawWalker(kiwi, { side: sprites.kiwiWalk, up: sprites.kiwiUp, down: sprites.kiwiDown, still: sprites.kiwiStill });
      if (carrying !== undefined) {
        this.drawFrame(sprites[carrying], 0, 32, kiwi.x, kiwi.y - 0.7, { scale: 1 });
      }
    }
  }

  /** Where a tile shows */
  private readonly place = ({ x, y }: Tile): Tile => this.turned ? { x: y, y: x } : { x, y };

  /** A walker as it shows */
  private view ({ x, y, distance, direction, heading, side }: Walker): Shown {
    if (!this.turned) {
      return { x, y, distance, direction, heading, side };
    }
    const looks = TURNED[heading];
    return { x: y, y: x, distance, direction: direction && TURNED[direction], heading: looks, side: looks === 'left' ? 'left' : 'right' };
  }

  private drawPredator ({ kind, walker: walking, alert, low }: Predator): void {
    const { sprites } = this;
    if (walking === undefined) {
      return;
    }
    const walker = this.view(walking);
    if (kind === 'stoat') {
      this.drawWalker(walker, { side: sprites.stoatWalk, up: sprites.stoatUp, down: sprites.stoatDown, weave: { up: 29, down: 36 } });
    } else if (kind === 'possum') {
      this.drawWalker(walker, { side: sprites.possumWalk, up: sprites.possumUp, down: sprites.possumDown });
    } else if (kind === 'ferret') {
      this.drawWalker(walker, { side: sprites.ferretWalk, up: sprites.ferretUp, down: sprites.ferretDown });
    } else if (walker.direction === undefined && low > 0.5 && walker.heading === 'up') {
      this.drawFrame(sprites.catCrouchUp, 0, FRAME, walker.x, walker.y, { lift: CAT_LIFT });
    } else if (walker.direction === undefined && low > 0.5 && walker.heading === 'down') {
      this.drawFrame(sprites.catCrouchDown, 0, FRAME, walker.x, walker.y, { lift: CAT_LIFT });
    } else if (walker.direction === undefined && low > 0 && (walker.heading === 'left' || walker.heading === 'right')) {
      const frame = Math.round(low * (CROUCH_FRAMES - 1));
      this.drawFrame(sprites.catCrouch, frame, FRAME, walker.x, walker.y, { flip: walker.side === 'left', lift: CAT_LIFT });
    } else {
      this.drawWalker(walker, { side: sprites.catWalk, up: sprites.catUp, down: sprites.catDown, lift: CAT_LIFT });
    }
    if (alert) {
      this.drawAlert(walker, kind === 'cat' ? CAT_LIFT : 0);
    }
  }

  private drawWalker ({ x, y, distance, direction, heading, side }: Shown, sheets: Sheets): void {
    const frame = direction === undefined ? 0 : Math.floor(distance * STEPS) % FRAMES;
    const upright = heading === 'up' || heading === 'down' ? heading : undefined;
    const sheet = upright && sheets[upright];
    if (upright !== undefined && sheet !== undefined) {
      if (sheets.weave === undefined) {
        this.drawFrame(sheet, frame, FRAME, x, y, { lift: sheets.lift });
      } else { // the first step, and then the same one mirrored
        this.drawFrame(sheet, frame % STEP_FRAMES, FRAME, x, y, { flip: frame >= STEP_FRAMES, axis: sheets.weave[upright], lift: sheets.lift });
      }
    } else {
      const sideways = direction === undefined ? sheets.still ?? sheets.side : sheets.side;
      this.drawFrame(sideways, frame, FRAME, x, y, { flip: side === 'left', lift: sheets.lift });
    }
  }

  /** Shows that a predator has noticed the kiwi */
  private drawAlert ({ x, y }: Tile, lift: number): void {
    const { context } = this;
    const left = Math.round((x + 0.5) * TILE) - 5;
    const top = Math.round((y - 0.45) * TILE) - lift * SCALE;
    context.fillStyle = '#000';
    context.fillRect(left - 4, top - 4, 18, 42);
    context.fillStyle = '#ffd84a';
    context.fillRect(left, top, 10, 20);
    context.fillRect(left, top + 25, 10, 9);
  }

  /** Around the middle of a tile, or of a place between two. The axis is the column of the picture that goes there. */
  private drawFrame (sheet: HTMLImageElement, frame: number, size: number, x: number, y: number,
    { flip = false, axis = size / 2, scale = SCALE, lift = 0 }: { flip?: boolean, axis?: number, scale?: number, lift?: number | undefined } = {}): void {
    if (sheet.naturalWidth === 0) {
      return; // it hasn't loaded
    }
    const { context } = this;
    const drawn = size * scale;
    context.save();
    context.translate(Math.round((x + 0.5) * TILE), Math.round((y + 0.5) * TILE));
    context.scale(flip ? -1 : 1, 1);
    context.drawImage(sheet, frame * size, 0, size, size, -axis * scale, -drawn / 2 - lift * scale, drawn, drawn);
    context.restore();
  }
}

/** Drawn small and then enlarged, so that its pixels match the pictures' */
function drawGround (maze: Maze, night: number): HTMLCanvasElement {
  const small = document.createElement('canvas');
  small.width = maze.width * TILE / SCALE;
  small.height = maze.height * TILE / SCALE;
  drawBush(context2d(small), maze, TILE / SCALE, night, MAPS.length);
  const canvas = document.createElement('canvas');
  canvas.width = maze.width * TILE;
  canvas.height = maze.height * TILE;
  const context = context2d(canvas);
  context.imageSmoothingEnabled = false;
  context.drawImage(small, 0, 0, canvas.width, canvas.height);
  return canvas;
}
