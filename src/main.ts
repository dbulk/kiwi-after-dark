import { el } from './dom.ts';
import { Game } from './game.ts';
import { Swipes, keyDirection } from './input.ts';
import { Loop } from './loop.ts';
import { seeded } from './random.ts';
import { Renderer } from './renderer.ts';
import { Shell, type Content } from './shell.ts';

const HELP = `Eat every grub.

Use the arrow keys or WASD, or swipe.`;

class GameElement extends Shell {
  private game = new Game(seeded(Date.now()));
  private readonly renderer = new Renderer();
  private readonly status = el('p', { className: 'status' });
  private readonly swipes = new Swipes();
  private readonly loop = new Loop((dt) => { this.step(dt); }, () => { this.draw(); });

  constructor () {
    super('Kiwi After Dark');
    const { canvas } = this.renderer;
    canvas.role = 'img';
    // Anywhere on the page, as a thumb rests below the maze
    this.page.addEventListener('pointerdown', ({ clientX, clientY }) => { this.swipes.begin(clientX, clientY); });
    this.page.addEventListener('pointermove', ({ clientX, clientY }) => {
      const direction = this.swipes.move(clientX, clientY);
      if (direction !== undefined) {
        this.game.turn(direction);
      }
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
      this.page.addEventListener(type, () => { this.swipes.end(); });
    }
    this.page.append(this.status, canvas);
    this.draw();
    void this.renderer.loaded.then(() => { this.draw(); });
  }

  protected newGame (): void {
    this.game = new Game(seeded(Date.now()));
  }

  protected setPlaying (playing: boolean): void {
    this.swipes.end();
    if (playing) {
      this.loop.start();
    } else {
      this.loop.stop();
    }
  }

  protected titleContent (): Content {
    return [HELP];
  }

  protected pauseContent (): Content {
    return this.titleContent();
  }

  protected formatScore (score: number): string {
    return score.toLocaleString();
  }

  protected keyDown (event: KeyboardEvent): void {
    const direction = keyDirection(event.code);
    if (direction !== undefined) {
      event.preventDefault(); // no scrolling
      this.game.turn(direction);
    } else if (event.code === 'KeyP') {
      this.pause();
    }
  }

  private step (dt: number): void {
    const { game } = this;
    for (const event of game.step(dt)) {
      this.sound.play(event);
    }
    if (game.won) {
      this.finish(game.score, 'Every grub eaten');
    }
  }

  private draw (): void {
    const { game, renderer: { canvas } } = this;
    this.renderer.draw(game);
    const status = `Score ${this.formatScore(game.score)}`;
    if (this.status.textContent !== status) {
      this.status.textContent = status;
      canvas.ariaLabel = `A kiwi in a maze of bush, with a stoat about. Grubs left: ${game.grubs.length}`;
    }
  }
}

customElements.define('kiwi-after-dark', GameElement);
