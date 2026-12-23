import grub from './assets/grub.png';
import kiwiDown from './assets/kiwi-down.png';
import kiwiStill from './assets/kiwi-peck.png';
import kiwiUp from './assets/kiwi-up.png';
import kiwiWalk from './assets/kiwi-walk.png';
import stoatDown from './assets/stoat-down.png';
import stoatUp from './assets/stoat-up.png';
import stoatWalk from './assets/stoat-walk.png';
import type { Game } from './game.ts';
import type { Maze } from './maze.ts';
import { seeded, type Random } from './random.ts';
import type { Walker } from './walker.ts';

// In canvas pixels. Pictures are drawn at exactly twice their size, to keep their pixels even.
const TILE = 84;
const SCALE = 2;
const FRAME = 64; // each frame of an animal's sheet, before scaling
const FRAMES = 8;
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
    grub: load(grub),
    kiwiDown: load(kiwiDown),
    kiwiStill: load(kiwiStill),
    kiwiUp: load(kiwiUp),
    kiwiWalk: load(kiwiWalk),
    stoatDown: load(stoatDown),
    stoatUp: load(stoatUp),
    stoatWalk: load(stoatWalk)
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
    for (const { x, y } of game.grubs) {
      this.drawFrame(sprites.grub, 0, 16, x, y);
    }
    const { kiwi, stoat } = game;
    this.drawWalker(stoat, { side: sprites.stoatWalk, up: sprites.stoatUp, down: sprites.stoatDown });
    this.drawWalker(kiwi, { side: sprites.kiwiWalk, up: sprites.kiwiUp, down: sprites.kiwiDown, still: sprites.kiwiStill });
  }

  private drawWalker ({ x, y, distance, direction, heading, side }: Walker, sheets: Sheets): void {
    const frame = direction === undefined ? 0 : Math.floor(distance * STEPS) % FRAMES;
    const upright = heading === 'up' || heading === 'down' ? sheets[heading] : undefined;
    if (upright !== undefined) {
      this.drawFrame(upright, frame, FRAME, x, y);
    } else {
      const sheet = direction === undefined ? sheets.still ?? sheets.side : sheets.side;
      this.drawFrame(sheet, frame, FRAME, x, y, side === 'left');
    }
  }

  /** Around the middle of a tile, or of a place between two */
  private drawFrame (sheet: HTMLImageElement, frame: number, size: number, x: number, y: number, flip = false): void {
    if (sheet.naturalWidth === 0) {
      return; // it hasn't loaded
    }
    const { context } = this;
    const drawn = size * SCALE;
    context.save();
    context.translate(Math.round((x + 0.5) * TILE), Math.round((y + 0.5) * TILE));
    context.scale(flip ? -1 : 1, 1);
    context.drawImage(sheet, frame * size, 0, size, size, -drawn / 2, -drawn / 2, drawn, drawn);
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
