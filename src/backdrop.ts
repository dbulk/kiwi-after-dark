import { Scene } from '@dbulk/game-shell';
import { seeded } from './random.ts';
import type { Sprites } from './renderer.ts';

const STILL = 0; // seconds in, with the kiwi and the stoat in view
const FRAME = 64; // pixels each way, of the animals' pictures
const FRAMES = 8;
const PACE = 0.85; // of its own width that the kiwi walks each second
const STRIDE = 9; // frames a second
const GROUND = 0.8; // how far down the ground starts
const FERNS = 16;

/** The bush at night behind the start screen, and the kiwi walking through it with a stoat behind */
export function makeNight (sprites: Sprites): Scene {
  const random = seeded(8);
  const ferns = Array.from({ length: FERNS }, () => ({ x: random(), size: random(), lean: random() - 0.5 }));

  return new Scene(STILL, (context, width, height, time) => {
    const unit = Math.min(width, height);
    const ground = height * GROUND;

    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#0b1826');
    sky.addColorStop(1, '#1f4a4a');
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#f0ecd2';
    context.beginPath();
    context.arc(width * 0.88, height * 0.13, unit * 0.06, 0, Math.PI * 2);
    context.fill();

    // Treetops, one row behind the other
    for (const { color, top, tall, wide } of [
      { color: '#17393b', top: 0.62, tall: 0.12, wide: 5 },
      { color: '#10292c', top: 0.74, tall: 0.09, wide: 8 }
    ]) {
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(0, height);
      for (let x = 0; x <= width + 4; x += 4) {
        const along = x / unit;
        context.lineTo(x, height * (top - tall * Math.abs(Math.sin(along * wide + wide)) - 0.02 * Math.sin(along * 31)));
      }
      context.lineTo(width, height);
      context.fill();
    }

    context.fillStyle = '#0b1c1b';
    context.fillRect(0, ground, width, height - ground);
    for (const { x, size, lean } of ferns) {
      drawFern(context, x * width, ground + 2, unit * (0.07 + 0.09 * size), lean + 0.04 * Math.sin(time * 0.8 + x * 20));
    }

    context.imageSmoothingEnabled = false;
    const size = Math.max(1, Math.round(unit * 0.2 / FRAME * 2) / 2) * FRAME;
    const frame = Math.floor(time * STRIDE) % FRAMES;
    const path = width + size * 4; // out of view for a while before they come round again
    const kiwi = (width * 0.45 + size + time * size * PACE) % path - size;
    // Their feet are a little above the bottom of their pictures
    drawFrame(context, sprites.stoatWalk, (frame + 3) % FRAMES, kiwi - size * 2.1, ground - size * 0.8, size);
    drawFrame(context, sprites.kiwiWalk, frame, kiwi, ground - size * 0.8, size);
  });
}

/** Fronds that curl over from one place, in silhouette */
function drawFern (context: CanvasRenderingContext2D, x: number, y: number, size: number, lean: number): void {
  context.strokeStyle = '#0b1c1b';
  context.lineCap = 'round';
  context.lineWidth = Math.max(2, size * 0.09);
  context.beginPath();
  for (const spread of [-1, -0.55, -0.15, 0.3, 0.7, 1.1]) {
    const across = (spread + lean * 0.4) * size;
    context.moveTo(x, y);
    context.quadraticCurveTo(x + across * 0.4, y - size * 1.2, x + across, y - size * (0.9 - Math.abs(spread) * 0.4));
  }
  context.stroke();
}

/** A picture that never loaded would throw */
function drawFrame (context: CanvasRenderingContext2D, image: HTMLImageElement, frame: number, x: number, y: number, size: number): void {
  if (image.complete && image.naturalWidth > 0) {
    context.drawImage(image, frame * FRAME, 0, FRAME, FRAME, Math.round(x), Math.round(y), size, size);
  }
}
