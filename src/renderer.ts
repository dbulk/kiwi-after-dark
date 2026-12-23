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
import type { Game, Trap } from './game.ts';
import type { Maze } from './maze.ts';
import type { Predator } from './predators.ts';
import { seeded, type Random } from './random.ts';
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

const PATH = '#64766a';
const PEBBLES = ['#6f8275', '#5a6b60'];
const BUSH = '#0d1f1a';
const LEAVES = ['#12291f', '#173527', '#1d4230', '#255039'];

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

export class Renderer {
  readonly canvas = document.createElement('canvas');
  /** Once every picture has loaded, or failed to. Until then they're left out. */
  readonly loaded: Promise<unknown>;
  private readonly context = context2d(this.canvas);
  private readonly sprites = {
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
  private maze: Maze | undefined;
  private ground: HTMLCanvasElement | undefined; // the maze, drawn once

  constructor () {
    this.loaded = Promise.allSettled(Object.values(this.sprites).map((image) => image.decode()));
  }

  draw (game: Game): void {
    const { canvas, context, sprites } = this;
    if (this.ground === undefined || this.maze !== game.maze) {
      this.maze = game.maze;
      canvas.width = game.maze.width * TILE;
      canvas.height = game.maze.height * TILE;
      this.ground = drawGround(game.maze);
    }
    context.imageSmoothingEnabled = false;
    context.drawImage(this.ground, 0, 0);
    for (const { x, y } of game.maze.burrows) {
      this.drawFrame(sprites.burrow, 0, 32, x, y);
    }
    for (const { x, y } of game.grubs) {
      this.drawFrame(sprites.grub, 0, 16, x, y);
    }
    for (const { tile, state, bait } of game.traps) {
      this.drawFrame(sprites.trap, TRAP_FRAMES.indexOf(state), 32, tile.x, tile.y);
      if (bait !== undefined) {
        this.drawFrame(sprites[bait], 0, 32, tile.x + TRAP_DOOR.x / TILE, tile.y + TRAP_DOOR.y / TILE, { scale: 1 });
      }
    }
    if (game.food !== undefined) {
      this.drawFrame(sprites[game.food.kind], 0, 32, game.food.tile.x, game.food.tile.y);
    }
    for (const predator of game.predators) {
      this.drawPredator(predator);
    }
    const { kiwi, fright, carrying } = game;
    if (Math.floor(fright / BLINK) % 2 === 0) {
      this.drawWalker(kiwi, { side: sprites.kiwiWalk, up: sprites.kiwiUp, down: sprites.kiwiDown, still: sprites.kiwiStill });
      if (carrying !== undefined) {
        this.drawFrame(sprites[carrying], 0, 32, kiwi.x, kiwi.y - 0.7, { scale: 1 });
      }
    }
  }

  private drawPredator ({ kind, walker, alert, low }: Predator): void {
    const { sprites } = this;
    if (walker === undefined) {
      return;
    }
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

  private drawWalker ({ x, y, distance, direction, heading, side }: Walker, sheets: Sheets): void {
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
  private drawAlert ({ x, y }: Walker, lift: number): void {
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

/** A stand-in until there are tiles for it: dark bush, on ground lit by the moon */
function drawGround (maze: Maze): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = maze.width * TILE;
  canvas.height = maze.height * TILE;
  const context = context2d(canvas);
  const random = seeded(1); // the same bush every time
  context.fillStyle = PATH;
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (maze.isOpen(x, y)) {
        speckle(context, random, x * TILE, y * TILE);
      } else {
        drawBush(context, random, x * TILE, y * TILE);
      }
    }
  }
  return canvas;
}

function speckle (context: CanvasRenderingContext2D, random: Random, left: number, top: number): void {
  for (let i = 0; i < 7; i++) {
    context.fillStyle = PEBBLES[i % PEBBLES.length];
    context.fillRect(left + snap(random() * (TILE - 12)), top + snap(random() * (TILE - 12)), 12, 6);
  }
}

function drawBush (context: CanvasRenderingContext2D, random: Random, left: number, top: number): void {
  context.fillStyle = BUSH;
  context.fillRect(left, top, TILE, TILE);
  for (let i = 0; i < 26; i++) {
    context.fillStyle = LEAVES[Math.floor(i / 26 * LEAVES.length)]; // the lightest on top
    const x = left + snap(random() * (TILE - 24));
    const y = top + snap(random() * (TILE - 18));
    context.fillRect(x + 6, y, 12, 18);
    context.fillRect(x, y + 6, 24, 6);
  }
}

/** Onto a grid of large pixels, to go with the pictures */
const snap = (at: number): number => Math.floor(at / 6) * 6;
