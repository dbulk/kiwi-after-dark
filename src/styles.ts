export default `
:host {
  /* Always at night, whatever the page's color scheme */
  color-scheme: dark;
  --fg: #eef2f4;
  --bg: #101c2b;
  --line: #34465a;
  --key: #2c3f55;
  --accent: #2f6fbd;
  /* Fills the box it's given, and measures itself by it */
  display: block;
  position: relative;
  height: 100%;
  min-height: 240px;
  overflow: auto;
  container-type: size;
  background: var(--bg);
  color: var(--fg);
  font-family: system-ui, sans-serif;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }

/* As wide as its height leaves room for. The maze is 15 tiles by 17, and goes right to the sides of a phone. */
.page { width: min(100%, max(200px, (100cqh - 92px) * 15 / 17), 720px); min-height: 100%; margin: 0 auto; padding: 10px 0; touch-action: none; user-select: none; -webkit-user-select: none; }
header { padding: 0 10px; display: flex; align-items: center; gap: 8px; }
h1 { flex: 1; margin: 0; font-size: 22px; }

button {
  min-height: 38px;
  padding: 0 14px;
  border: 0;
  border-radius: 6px;
  background: var(--key);
  color: var(--fg);
  font: 600 15px system-ui, sans-serif;
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
button:disabled, button[aria-disabled=true] { opacity: .45; cursor: default; }
button:focus-visible { outline: 3px solid #4b8fe2; outline-offset: 2px; }
@media (hover: hover) { button:not(:disabled, [aria-disabled=true]):hover { filter: brightness(.93); } }
.primary { background: var(--accent); color: #fff; }

/* Over the game only, dimming it, as the page around it stays in use */
dialog {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: min(320px, calc(100% - 32px));
  height: fit-content;
  max-height: calc(100% - 20px);
  margin: auto;
  overflow: auto;
  box-shadow: 0 0 0 100vmax rgb(0 0 0 / .45);
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--bg);
  color: var(--fg);
  text-align: center;
}
h2 { margin: 4px 0 8px; font-size: 20px; }
dialog p { margin: 0 0 18px; line-height: 1.5; white-space: pre-line; }

/* High scores */
dialog .other { margin: 0 8px 0 0; }
.scores { margin-bottom: 16px; }
.scores p { margin-bottom: 10px; }
.scores form { display: flex; justify-content: center; gap: 8px; margin-bottom: 14px; }
.slots { --slot: 38px; width: calc(var(--slot) * 3); overflow: clip; border-radius: 6px; }
.slots:focus-within { outline: 3px solid #4b8fe2; outline-offset: 2px; }
.scores input {
  /* A letter in each slot. One slot wider than what shows, or the space after the last letter scrolls the first out of view. */
  display: block;
  width: calc(var(--slot) * 4);
  height: 44px;
  padding: 0 0 0 calc((var(--slot) - 4px - 1ch) / 2);
  border: 0;
  border-radius: 0;
  outline: none;
  background: linear-gradient(90deg, var(--key) calc(100% - 4px), transparent 0) 0 0 / var(--slot) 100%;
  color: var(--fg);
  font: 700 26px ui-monospace, monospace;
  letter-spacing: calc(var(--slot) - 1ch);
  text-transform: uppercase;
}
.tabs { display: flex; gap: 4px; margin-bottom: 8px; }
.tabs button { flex: 1; min-height: 32px; padding: 0 4px; font-size: 13px; background: none; }
.tabs [aria-pressed=true] { background: var(--key); }
.scores ol { margin: 0; padding: 0; list-style: none; counter-reset: place; font-variant-numeric: tabular-nums; }
.scores li { display: flex; gap: 10px; padding: 3px 8px; border-radius: 4px; counter-increment: place; }
.scores li::before { content: counter(place); width: 2ch; text-align: right; opacity: .6; }
.scores li span { flex: 1; text-align: left; }
.scores .new { background: var(--accent); color: #fff; }
.scores .none { justify-content: center; opacity: .6; }
.scores .none::before { content: none; }

/* This game */
.status { margin: 6px 10px; font-weight: 600; font-variant-numeric: tabular-nums; }
.page canvas { display: block; width: 100%; }
`;
