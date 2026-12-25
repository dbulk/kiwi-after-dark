export default `
:host {
  /* Always at night, whatever the page's color scheme */
  color-scheme: dark;
  --fg: #eef2f4;
  --bg: #101c2b;
  --line: #34465a;
  --key: #2c3f55;
}

/* As wide as its height leaves room for. The game sets --shape to the maze's width over its height. */
.page { width: min(100%, max(calc(200 * var(--px)), (100cqh - calc(92 * var(--px))) * var(--shape))); min-height: 100%; margin: 0 auto; padding: calc(10 * var(--px)) 0; touch-action: none; user-select: none; -webkit-user-select: none; }
header { padding: 0 calc(10 * var(--px)); }

.start {
  --bg: #0b1826;
  --key: rgb(42 68 66 / .9);
  --go: #c9d64f;
  --on-go: #1a2108;
  --veil: rgb(8 20 24 / .85);
}
.start h1 { color: #f2ecd0; }
.start h1 svg { width: min(82cqw, 88cqh); filter: drop-shadow(0 .8cqh 0 #6b4a2c); }
.start a { color: inherit; }
.status { font-size: calc(16 * var(--px)); margin: calc(6 * var(--px)) calc(10 * var(--px)); font-weight: 600; font-variant-numeric: tabular-nums; }
.page canvas { display: block; width: 100%; }
`;
