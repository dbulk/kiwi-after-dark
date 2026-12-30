import { el, link } from '@dbulk/game-shell';
import { Shell, type Content } from '@dbulk/game-shell/shell';
import { makeNight } from './backdrop.ts';
import { Game, type GameEvent } from './game.ts';
import { Swipes, keyDirection } from './input.ts';
import { LOGO } from './logo.ts';
import { Loop } from './loop.ts';
import { TURNED, type Direction } from './maze.ts';
import { night } from './nights.ts';
import { seeded } from './random.ts';
import { Renderer } from './renderer.ts';
import { Sound } from './sound.ts';
import styles from './styles.ts';

const HELP = `Eat every grub, and don't get caught.

Arrow keys, WASD or swipe`;

const REPO = 'https://github.com/dbulk/kiwi-after-dark';

const credits = (): Content => [
  el('p', {}, 'Made by ', link('Dave Bulkin', 'https://dave.bulkin.net'),
    '\nCode on ', link('GitHub', REPO), ', under the ', link('MIT license', `${REPO}/blob/main/LICENSE`),
    '\nArt includes AI-generated images, edited for the game, under ', link('its own license', `${REPO}/blob/main/LICENSE-ART.md`),
    '\nLogo lettering from ', link('Chango', 'https://fonts.google.com/specimen/Chango'), ' by Fontstage'),
  el('p', {}, 'Real kiwi need help too: see ', link('Predator Free 2050', 'https://www.doc.govt.nz/nature/pests-and-threats/predator-free-2050/'))
];

const formatScore = (score: number): string => score.toLocaleString();

const onButton = (event: Event): boolean => event.composedPath()[0] instanceof HTMLButtonElement;

class GameElement extends Shell {
  private night = 1;
  private game = new Game(seeded(Date.now()), night(1));
  private readonly renderer = new Renderer();
  protected readonly sound = new Sound(this.volume);
  protected readonly logo = LOGO;
  protected readonly backdrop = makeNight(this.renderer.sprites);
  private readonly status = el('p', { className: 'status' });
  private readonly swipes = new Swipes();
  private readonly loop = new Loop((dt) => { this.step(dt); }, () => { this.draw(); });

  constructor () {
    super({
      name: 'Kiwi After Dark',
      prefix: 'kiwi-after-dark:',
      styles,
      countIn: true,
      scores: { board: 'main', format: formatScore }
    });
    const { canvas } = this.renderer;
    canvas.role = 'img';
    // Anywhere on the page, as a thumb rests below the maze. It still gets touches while a dialog is open.
    this.page.addEventListener('pointerdown', ({ clientX, clientY }) => {
      if (this.state === 'playing' || this.state === 'counting') {
        this.swipes.begin(clientX, clientY);
      }
    });
    this.page.addEventListener('pointermove', ({ clientX, clientY }) => {
      const direction = this.swipes.move(clientX, clientY);
      if (direction !== undefined) {
        this.steer(direction);
      }
    });
    this.page.addEventListener('pointerup', (event) => {
      if (this.swipes.end() && event.pointerType === 'touch' && !onButton(event)) {
        this.eat();
      }
    });
    for (const type of ['pointercancel', 'pointerleave']) {
      this.page.addEventListener(type, () => { this.swipes.end(); });
    }
    this.page.append(this.status, canvas);
    this.draw();
    void this.renderer.loaded.then(() => { this.draw(); this.backdrop.draw(); });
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

  protected startCount (): void {
    this.draw(); // the next night's maze
  }

  protected helpContent (): Content {
    return [HELP];
  }

  protected creditsContent (): Content {
    return credits();
  }

  protected pauseContent (): Content {
    return this.helpContent();
  }

  protected keyDown (event: KeyboardEvent): void {
    const direction = keyDirection(event.code);
    if (direction !== undefined) {
      event.preventDefault(); // no scrolling
      this.steer(direction);
    } else if (event.code === 'KeyE') {
      this.eat();
    } else if (event.code === 'KeyP') {
      this.pause();
    }
  }

  protected listen (signal: AbortSignal): void {
    const resizing = new ResizeObserver(this.fit);
    resizing.observe(this);
    signal.addEventListener('abort', () => { resizing.disconnect(); });
    this.fit();
  }

  /** Turns the maze in a tall box, such as a phone held upright. Only what's seen turns, so the game is the same. */
  private readonly fit = (): void => {
    const { width, height } = this.game.maze;
    const turned = this.clientHeight > this.clientWidth;
    if (turned !== this.renderer.turned) {
      this.pause(); // it's not where it was
      this.renderer.turned = turned;
      this.draw();
    }
    this.page.classList.toggle('turned', turned);
    this.page.style.setProperty('--shape', String(turned ? height / width : width / height));
  };

  /** Takes the way it looks to the player */
  private steer (direction: Direction): void {
    this.game.turn(this.renderer.turned ? TURNED[direction] : direction);
  }

  private eat (): void {
    if (this.state === 'playing') { // not during the count
      this.hear(this.game.eat());
    }
  }

  private hear (events: GameEvent[]): void {
    events.forEach((event) => { this.sound.play(event); });
  }

  private step (dt: number): void {
    const { game } = this;
    this.hear(game.step(dt));
    if (game.won) {
      const news = this.news();
      this.night++;
      this.game = new Game(seeded(Date.now()), night(this.night), game);
      this.interrupt(`Night ${this.night}`, news, 'Go');
    } else if (game.over) {
      this.finish(`The ${game.caughtBy} got you`, { score: game.score, note: `You made it to night ${this.night}.` });
    }
  }

  /** What the next night has that this one doesn't */
  private news (): string[] {
    const { predators: already } = night(this.night);
    const { predators, map } = night(this.night + 1);
    const news: string[] = [];
    if (predators.length > already.length) {
      const arrival = predators[predators.length - 1];
      news.push(`Watch out for ${already.includes(arrival) ? 'another' : 'the'} ${arrival}.`);
    }
    if (map.includes('B') && this.game.maze.burrows.length === 0) {
      news.push('There are two burrows. Go in one, and come out of the other.');
    }
    return news;
  }

  private draw (): void {
    const { game, renderer: { canvas } } = this;
    this.renderer.draw(game, this.night);
    const carrying = game.carrying === undefined ? '' : `. Carrying ${game.carrying}: put it in a trap, or E to eat it`;
    const status = `Night ${this.night}, score ${formatScore(game.score)}, lives ${game.lives}${carrying}`;
    if (this.status.textContent !== status) {
      this.status.textContent = status;
      canvas.ariaLabel = `A kiwi in a maze of bush, with these about: ${game.predators.map(({ kind }) => kind).join(', ')}. Lives: ${game.lives}, grubs left: ${game.grubs.length}`;
    }
  }
}

customElements.define('kiwi-after-dark', GameElement);
