import { el } from './dom.ts';
import { Game, type GameEvent } from './game.ts';
import { Swipes, keyDirection } from './input.ts';
import { Loop } from './loop.ts';
import { seeded } from './random.ts';
import { Renderer } from './renderer.ts';
import { Shell, type Content } from './shell.ts';

const HELP = `Eat every grub, and stay away from the stoat and the cat. The stoat follows your scent. The cat lies in wait, and sprints when it sees you down a path.

Pick up food and run through a trap to bait it. Eggs catch the stoat, fish catches the cat, and pavlova catches either. Or eat the food yourself, for points.

Move: arrow keys or WASD, or swipe
Eat what you carry: E, or tap`;

const onButton = (event: Event): boolean => event.composedPath()[0] instanceof HTMLButtonElement;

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
    this.page.addEventListener('pointerup', (event) => {
      if (this.swipes.end() && event.pointerType === 'touch' && !onButton(event)) {
        this.hear(this.game.eat());
      }
    });
    for (const type of ['pointercancel', 'pointerleave']) {
      this.page.addEventListener(type, () => { this.swipes.end(); });
    }
    this.page.append(this.status, canvas);
    this.page.style.setProperty('--shape', String(this.game.maze.width / this.game.maze.height));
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
    } else if (event.code === 'KeyE') {
      this.hear(this.game.eat());
    } else if (event.code === 'KeyP') {
      this.pause();
    }
  }

  private hear (events: GameEvent[]): void {
    events.forEach((event) => { this.sound.play(event); });
  }

  private step (dt: number): void {
    const { game } = this;
    this.hear(game.step(dt));
    if (game.over) {
      this.finish(game.score, game.won ? 'Every grub eaten' : `The ${game.caughtBy} got you`);
    }
  }

  private draw (): void {
    const { game, renderer: { canvas } } = this;
    this.renderer.draw(game);
    const carrying = game.carrying === undefined ? '' : `. Carrying ${game.carrying}: put it in a trap, or E to eat it`;
    const status = `Score ${this.formatScore(game.score)}, lives ${game.lives}${carrying}`;
    if (this.status.textContent !== status) {
      this.status.textContent = status;
      canvas.ariaLabel = `A kiwi in a maze of bush, with a stoat and a cat about. Lives: ${game.lives}, grubs left: ${game.grubs.length}`;
    }
  }
}

customElements.define('kiwi-after-dark', GameElement);
