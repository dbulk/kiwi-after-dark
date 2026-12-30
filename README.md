# Kiwi After Dark

Slip through the night bush as a kiwi, digging up grubs and leading the predators into traps.

There are ten mazes, one for each night, and four predators: stoat, ferret, cat and possum. Each hunts in its own way, and has a food that will lure it into a trap. [design.md](design.md) has the rules and the thinking behind them.

## Put it on your site

Unzip the [latest release](https://github.com/dbulk/kiwi-after-dark/releases/latest) into a folder on your site, load its script, and put the game where you want it:

```html
<script type="module" src="/kiwi-after-dark/kiwi-after-dark.js"></script>
<kiwi-after-dark style="height: 700px"></kiwi-after-dark>
```

It fills the box it's given, so give it a height. The `index.html` in the folder plays it on a page of its own. `icon.svg` and `apple-touch-icon.png` are the game's icons, for your pages to use. The player's ten best games, their initials and the sound setting are kept in `localStorage`, under keys starting with `kiwi-after-dark:`.

### Your name or logo

Set `byline` for a text under the game's name, and `credits-logo` for a logo on the credits page. With `credits-logo-dark` too, it shows whichever logo suits its background:

```html
<kiwi-after-dark byline="by Us" credits-logo="/logo.svg"></kiwi-after-dark>
```

### Sound

By itself the game has its own sound button. Set `effects-volume`, from 0 to 1, and it uses that and hides its button. The element's `channels` property lists the sounds it has, `['effects']` here.

```js
document.querySelector('kiwi-after-dark').setAttribute('effects-volume', '0.5');
```

### High scores

By itself the game shows only the player's own ten best. To have public scores, set the element's `scores` property to an object that keeps them:

```js
await customElements.whenDefined('kiwi-after-dark');
document.querySelector('kiwi-after-dark').scores = {
  start () {}, // a new game has begun
  async top (board) { return { week: [], all: [{ initials: 'ABC', score: 500 }] }; },
  async submit (board, initials, score) { /* store it, and return the same as top() */ }
};
```

- Each table has up to ten scores, highest first. `board` is always `'main'` here.
- The game asks for three initials, A to Z, when a score makes either table, and then calls `submit`.
- To turn down some initials, throw an error whose `name` is `InitialsError`, and the game asks for others. After any other error it shows the player's own scores.
- Scores come from the browser, so anyone can make one up. `scores.json`, beside the script, helps you turn down the unbelievable ones: for each board, the `most` a game can score and the most `perSecond` since it began. They are about three times what a near-perfect player manages.

## Development

`npm install`, then `npm start` to play it, `npm test` and `npm run lint` to check it, and `npm run build` to write it to `dist/`. Pushing a version tag publishes a release.

## License

The code is [MIT](LICENSE). The art has [its own license](LICENSE-ART.md): use it for anything with credit, except training AI. It includes AI-generated images, edited for the game. The logo's lettering is from Chango by Fontstage, under the SIL Open Font License.
