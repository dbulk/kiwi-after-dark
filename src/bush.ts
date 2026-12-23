import type { Maze } from './maze.ts';
import { seeded, type Random } from './random.ts';

// Everything here is in the pictures' own pixels, which the renderer then enlarges
const OVERHANG = 3; // how far leaves reach over a path
const CORNER = 7; // the rounding of the bush's corners
const SHADOW = 6; // cast on the path below

type Plant = 'fern' | 'tree' | 'flax' | 'cabbage';

/** A kind of bush. Colors go from dark to light. */
interface Look {
  readonly path: string
  readonly pebbles: readonly string[]
  readonly shadow: string
  readonly under: string
  readonly leaves: readonly string[]
  /** For ferns, flax and cabbage trees, to stand out from the trees */
  readonly fronds: readonly string[]
  /** The more often one is listed, the more there are */
  readonly plants: readonly Plant[]
  readonly flowers?: readonly string[]
  /** In pixels across */
  readonly flowerSize?: number
}

/** One for each night, and then they start again. The paths stay about as bright, so that the animals stand out as well. */
const LOOKS: readonly Look[] = [
  { // fern gully
    path: '#64766a', pebbles: ['#6f8275', '#5a6b60', '#55675a'], shadow: '#47574d', under: '#0a1814',
    leaves: ['#10261d', '#173527', '#1f4531', '#2b5a3d', '#3a714b'],
    fronds: ['#14301f', '#1f4a2c', '#2f683a', '#488a4b', '#6fae62'],
    plants: ['fern', 'fern', 'fern', 'tree']
  },
  { // beech forest, blue with moonlight
    path: '#66737c', pebbles: ['#73818a', '#5b6871', '#566269'], shadow: '#48545c', under: '#09141b',
    leaves: ['#0f222b', '#16323b', '#1f444c', '#2d5b60', '#437777'],
    fronds: ['#123029', '#1c473a', '#2a624c', '#3e8062', '#5f9f7c'],
    plants: ['tree', 'tree', 'tree', 'tree', 'fern']
  },
  { // manuka in flower
    path: '#77715f', pebbles: ['#847e6b', '#6b6554', '#645e4e'], shadow: '#565142', under: '#12160d',
    leaves: ['#1c2413', '#29331a', '#384423', '#4a582e', '#61703c'],
    fronds: ['#26301a', '#374523', '#4c5e2e', '#66793c', '#87984f'],
    plants: ['tree', 'tree', 'tree', 'cabbage'],
    flowers: ['#d9c9d3', '#b98fa8']
  },
  { // flax swamp
    path: '#5d7476', pebbles: ['#698284', '#53686a', '#4c6163'], shadow: '#405355', under: '#071718',
    leaves: ['#0c2423', '#123331', '#1a4540', '#265b52', '#377466'],
    fronds: ['#1d3a22', '#2d5529', '#467234', '#669142', '#92b159'],
    plants: ['flax', 'flax', 'flax', 'cabbage', 'tree']
  },
  { // pohutukawa by the sea
    path: '#7a7068', pebbles: ['#887d74', '#6e645d', '#675d56'], shadow: '#584f49', under: '#10131a',
    leaves: ['#182229', '#213132', '#2c423d', '#3b5649', '#4f6d58'],
    fronds: ['#1f3328', '#2e4a35', '#416444', '#5a8055', '#7c9d6c'],
    plants: ['tree', 'tree', 'tree', 'flax'],
    flowers: ['#c4363b', '#a02a35', '#dc4f4c'],
    flowerSize: 3
  }
];

/** Counted from 1, as the nights are. A maze doesn't get the same look when it comes round again. */
function lookFor (night: number, mazes: number): Look {
  return LOOKS[(night - 1 + Math.floor((night - 1) / mazes)) % LOOKS.length];
}

/** The bush and the paths, with so many pixels to a tile */
export function drawBush (context: CanvasRenderingContext2D, maze: Maze, tile: number, night: number, mazes: number): void {
  const look = lookFor(night, mazes);
  const random = seeded(night); // the same bush every time
  const width = maze.width * tile;
  const height = maze.height * tile;
  const isBush = (x: number, y: number): boolean => !maze.isOpen(Math.floor(x / tile), Math.floor(y / tile));
  const dot = (x: number, y: number, color: string, wide = 1): void => {
    context.fillStyle = color;
    context.fillRect(x, y, wide, 1);
  };

  context.fillStyle = look.path;
  context.fillRect(0, 0, width, height);
  for (let i = 0; i < maze.width * maze.height * 6; i++) {
    const wide = 2 + Math.floor(random() * 4);
    context.fillStyle = pick(random, look.pebbles);
    context.fillRect(Math.floor(random() * width), Math.floor(random() * height), wide, random() < 0.3 ? 2 : 1);
  }

  const solid = (x: number, y: number): boolean => isBush(x, y) && !isCutOff(maze, tile, x, y);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (solid(x, y)) {
        dot(x, y, look.under);
      } else if (solid(x, y - SHADOW) || solid(x - 2, y - 2)) {
        dot(x, y, look.shadow);
      }
    }
  }

  /** A pixel of a plant, unless it's too far over a path */
  const leaf = (x: number, y: number, color: string): void => {
    const [left, top] = [Math.round(x), Math.round(y)];
    const near = [[0, 0], [OVERHANG, 0], [-OVERHANG, 0], [0, OVERHANG], [0, -OVERHANG]];
    if (near.some(([dx, dy]) => solid(left + dx, top + dy))) {
      dot(left, top, color);
    }
  };
  const step = tile / 2;
  for (let y = step / 2; y < height; y += step) { // from the back to the front
    for (let x = step / 2; x < width; x += step) {
      const at = [x + (random() - 0.5) * 9, y + (random() - 0.5) * 9] as const;
      const plant = pick(random, look.plants);
      if (isBush(x, y)) {
        PLANTS[plant](leaf, random, ...at, look);
      }
    }
  }
}

/** Whether it's in the corner of a tile with paths on both sides */
function isCutOff (maze: Maze, tile: number, x: number, y: number): boolean {
  const [column, row] = [Math.floor(x / tile), Math.floor(y / tile)];
  const [inX, inY] = [x - column * tile, y - row * tile];
  const sideX = inX < tile / 2 ? -1 : 1;
  const sideY = inY < tile / 2 ? -1 : 1;
  if (!maze.isOpen(column + sideX, row) || !maze.isOpen(column, row + sideY)) {
    return false;
  }
  const dx = CORNER - Math.min(inX, tile - 1 - inX);
  const dy = CORNER - Math.min(inY, tile - 1 - inY);
  return dx > 0 && dy > 0 && Math.hypot(dx, dy) > CORNER;
}

type Leaf = (x: number, y: number, color: string) => void;

const pick = <T>(random: Random, from: readonly T[]): T => from[Math.floor(random() * from.length)];

const shade = (colors: readonly string[], light: number): string =>
  colors[Math.max(0, Math.min(colors.length - 1, Math.floor(light * colors.length)))];

/** The moon is up and to the left */
const lit = (angle: number): number => 0.5 - 0.5 * Math.cos(angle - Math.PI / 4);

const PLANTS: Readonly<Record<Plant, (leaf: Leaf, random: Random, x: number, y: number, look: Look) => void>> = {
  /** A round crown, in clumps */
  tree (leaf, random, x, y, { leaves, flowers, flowerSize = 2 }) {
    const radius = 11 + random() * 4;
    const clumps = Array.from({ length: 7 }, (_, i) => {
      const angle = i * 2.4 + random();
      const out = i === 0 ? 0 : radius * 0.55;
      return { x: x + Math.cos(angle) * out, y: y + Math.sin(angle) * out, size: radius * (0.42 + random() * 0.15) };
    }).sort((a, b) => a.y - b.y);
    for (const clump of clumps) {
      const height = 0.5 - ((clump.x - x) + (clump.y - y) * 1.4) / radius / 4.5; // the near side is darker
      for (let dy = -clump.size; dy <= clump.size; dy++) {
        for (let dx = -clump.size; dx <= clump.size; dx++) {
          const far = Math.hypot(dx, dy) / clump.size;
          if (far <= 1) {
            const light = height - (dx + dy * 1.3) / clump.size * 0.25 + (random() - 0.5) * 0.22;
            leaf(clump.x + dx, clump.y + dy, far > 0.82 && dx + dy > 0 ? leaves[0] : shade(leaves, light));
          }
        }
      }
      if (flowers !== undefined) {
        for (let i = random() * 3; i > 0; i--) {
          const [fx, fy] = [clump.x + (random() - 0.6) * clump.size, clump.y + (random() - 0.6) * clump.size];
          const color = pick(random, flowers);
          for (let part = 0; part < flowerSize * flowerSize - 1; part++) { // all but one corner
            leaf(fx + part % flowerSize, fy + Math.floor(part / flowerSize), color);
          }
        }
      }
    }
  },

  /** Fronds all round, from above */
  fern (leaf, random, x, y, { fronds, under }) {
    for (let dy = -13; dy <= 13; dy++) { // dark behind it, to set it apart from the next
      for (let dx = -15; dx <= 15; dx++) {
        if (Math.hypot(dx / 15, dy / 13) < 1) {
          leaf(x + dx, y + dy, under);
        }
      }
    }
    const count = 7 + Math.floor(random() * 2);
    const turn = random() * Math.PI;
    const bend = random() < 0.5 ? 0.35 : -0.35;
    for (let i = 0; i < count; i++) {
      const length = 16 + random() * 4;
      const start = turn + i / count * Math.PI * 2;
      for (let along = 2; along < length; along++) {
        const part = along / length;
        const angle = start + bend * part;
        const [cx, cy] = [x + Math.cos(angle) * along, y + Math.sin(angle) * along * 0.9];
        const light = 0.15 + lit(angle) * 0.6;
        const reach = (along % 3 === 0 ? 2.2 : 4.4) * Math.sin(Math.PI * Math.min(1, part * 0.75 + 0.2)); // notched, like leaflets
        for (let side = 1; side <= reach; side++) {
          leaf(cx - Math.sin(angle) * side - Math.cos(angle) * side * 0.4, cy + Math.cos(angle) * side - Math.sin(angle) * side * 0.4, shade(fronds, light));
          leaf(cx + Math.sin(angle) * side - Math.cos(angle) * side * 0.4, cy - Math.cos(angle) * side - Math.sin(angle) * side * 0.4, shade(fronds, light - 0.2));
        }
        leaf(cx, cy, shade(fronds, light + 0.25));
      }
    }
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) {
      leaf(x + dx, y + dy, fronds[0]);
    }
  },

  /** A fan of long blades */
  flax (leaf, random, x, y, { fronds }) {
    const count = 11;
    const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => Math.abs(b - 5) - Math.abs(a - 5)); // the middle in front
    for (const i of order) {
      const lean = (i - (count - 1) / 2) / count * 2.7 + (random() - 0.5) * 0.2;
      const length = 17 + random() * 7;
      const light = 0.55 - lean * 0.22 + (random() - 0.5) * 0.25;
      for (let along = 0; along < length; along++) {
        const part = along / length;
        const cx = x + Math.sin(lean) * along;
        const cy = y + 9 - Math.cos(lean) * along + Math.abs(lean) * part * part * 7; // the outer ones droop
        const tone = light * (0.45 + part * 0.75);
        leaf(cx - 1, cy, fronds[0]);
        leaf(cx, cy, shade(fronds, tone + 0.15));
        if (part < 0.75) {
          leaf(cx + 1, cy, shade(fronds, tone - 0.05));
        }
      }
    }
  },

  /** Thin spikes all round */
  cabbage (leaf, random, x, y, { fronds }) {
    const count = 22;
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + random() * 0.3;
      const length = 9 + random() * 8;
      const light = 0.2 + lit(angle) * 0.65;
      for (let along = 1; along < length; along++) {
        const [cx, cy] = [x + Math.cos(angle) * along, y + Math.sin(angle) * along];
        leaf(cx + 1, cy + 1, fronds[0]);
        leaf(cx, cy, shade(fronds, light + along / length * 0.2));
      }
    }
  }
};
