import { el } from './dom.ts';
import { Game, type GameEvent } from './game.ts';
import { Swipes, keyDirection } from './input.ts';
import { Loop } from './loop.ts';
import { night } from './nights.ts';
import { seeded } from './random.ts';
import { Renderer } from './renderer.ts';
import { Shell, type Content } from './shell.ts';

const HELP = `Eat every grub, and don't get caught.

Arrow keys, WASD or swipe`;

const onButton = (event: Event): boolean => event.composedPath()[0] instanceof HTMLButtonElement;

class GameElement extends Shell {
  private night = 1;
  private game = new Game(seeded(Date.now()), night(1));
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
    this.night = 1;
    this.game = new Game(seeded(Date.now()), night(1));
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
    if (game.won) {
      const already = night(this.night).predators;
      this.night++;
      this.game = new Game(seeded(Date.now()), night(this.night), game);
      const { predators } = night(this.night);
      const arrival = predators.length > already.length ? predators[predators.length - 1] : undefined;
      this.interrupt(`Night ${this.night}`, arrival === undefined ? [] : [`Watch out for ${already.includes(arrival) ? 'another' : 'the'} ${arrival}.`], 'Go');
    } else if (game.over) {
      this.finish(game.score, `The ${game.caughtBy} got you`, `You made it to night ${this.night}. `);
    }
  }

  private draw (): void {
    const { game, renderer: { canvas } } = this;
    this.renderer.draw(game);
    const carrying = game.carrying === undefined ? '' : `. Carrying ${game.carrying}: put it in a trap, or E to eat it`;
    const status = `Night ${this.night}, score ${this.formatScore(game.score)}, lives ${game.lives}${carrying}`;
    if (this.status.textContent !== status) {
      this.status.textContent = status;
      canvas.ariaLabel = `A kiwi in a maze of bush, with these about: ${game.predators.map(({ kind }) => kind).join(', ')}. Lives: ${game.lives}, grubs left: ${game.grubs.length}`;
    }
  }
}

customElements.define('kiwi-after-dark', GameElement);
