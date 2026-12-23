# Design notes

What the game is meant to be, and how to get there. **Decided** is settled. **Proposed** is a starting point, to be changed by what the prototype shows.

## Decided

- You are a kiwi, out at night in a maze of New Zealand bush, eating what you find and staying away from predators.
- The predators are introduced species that threaten kiwi: stoat, ferret, feral cat and possum.
- Small food is grubs, wētā or the like. Kiwifruit matters most of the fruit, others may join it, and pavlova is the top prize.
- The opening screen can link to [Predator Free 2050](https://www.doc.govt.nz/nature/pests-and-threats/predator-free-2050/). It's a plain link: no logo, and nothing to suggest that the Department of Conservation is behind the game.
- Sprites are made outside this repo. Everything has to be recognizable at the size it's played.

## Proposed rules

**The kiwi is always prey.** Nothing turns the chase around. You get rid of a predator by leading it somewhere.

- **Goal:** eat all the grubs in the maze to finish the night. The next has a new maze or harder predators.
- **Moving:** along the paths, a tile at a time underneath, drawn smoothly. A turn pressed a little early is kept until the next corner.
- **Traps:** boxes at fixed spots. Running through one arms it, and the next predator to enter is caught. A sprung trap needs time before it can be armed again, so waiting beside one doesn't work.
- **Coming back:** a caught predator is replaced after a while by another from the edge of the maze, a little faster.
- **Fruit is bait:** you carry one piece. Drop it to draw predators away or into a trap, or eat it for points. Pavlova is rare, worth the most, and the strongest bait.
- **Burrows:** a few places to hide, for a short time. Not safe from the ferret.
- **Lives:** three, to start with.

| Predator | How it hunts | How you beat it | Looks |
|---|---|---|---|
| Stoat | follows your scent trail, which fades | lead the trail through an armed trap | small, chestnut, black tail tip |
| Ferret | patrols, and goes into burrows | leave the burrow in time, or bait it | larger, pale, dark mask |
| Feral cat | waits, then sprints when it sees you down a path | break its line of sight, or run it over a trap | tall ears, long tail, eyes that shine |
| Possum | wanders, slowly, and eats fruit | bait it | round, bushy tail, big ears |

The stoat and ferret are the two most easily confused, so they differ in size, brightness and movement as well as color.

**Tone:** a little spooky, never gory. A caught predator is boxed up and gone. The kiwi is startled and runs off.

## Look and sound

- One look, at night, whatever the page's color scheme. Moonlight and shadow set the mood, but paths, predators and traps stay easy to see.
- The mazes, characters, layout and sounds are our own: ferns, logs, streams and roots for walls, not plain lines, and no pen of predators in the middle.
- Night sounds, made as tones to start with: rustles, a kiwi's call, a trap snapping shut.
- Nothing is told by color or sound alone.

## Size

- Start with mazes 15 tiles wide and 17 high. On a phone 360 px wide, that makes a tile 24 px.
- Characters are drawn about one and a half tiles across, over the edges of the path.
- The score and lives need a strip beside or above the maze, and touch needs room or swipes.

## Sprites

Try one kiwi and one stoat in the maze, at phone size, before making the rest. Sizes are a first guess, at 32 px to a tile.

| Sprite | Size | Frames |
|---|---|---|
| Kiwi | 64×64 | walk 8, up 8, down 8, peck 5 (made); startled, if a hop in code isn't enough |
| Stoat | 64×64 | walk 8, up 8, down 8 (made) |
| Cat | 64×64 | walk 8, crouch 6 (made) |
| Ferret | 64×64 | walk 8 (made) |
| Possum | 64×64 | walk 8 (made) |
| Trap | 32×32 | idle, armed, sprung (made, drawn in code) |
| Burrow | 32×32 | 1 (made) |
| Grub | 16×16 | 1 (made, drawn in code) |
| Wētā | 32×32 | 1, if we have them |
| Kiwifruit, pavlova | 32×32 | 1 each (made) |
| Other fruit | 32×32 | 1 each |
| Bush walls and ground | 32×32 | a set of tiles that join up, and a few variations |

- PNG with a clear background. Characters face right, and are mirrored to face left. Going up and down needs a back and a front view, as a side view throughout looked wrong in the maze. They come from one turnaround image of eight views, such as `art/kiwi-rotate.png`, and are made to waddle by moving the legs and body in code.
- Every one should be recognizable as a plain silhouette.
- The art is under `LICENSE-ART.md`, not the MIT `LICENSE`. The ban on training AI has to stay, as it comes from the image generator's terms.
- `art/` keeps the images as they were generated, and a `-fixed` copy of each still that needed cleaning, which the animations start from. `src/assets/` has the cleaned sheets the game uses: one row of 64×64 frames, facing right. Walks are 8 frames, looped. The kiwi's peck is 5: standing, two on the way down, touching, rising. The cat's crouch is 6, from standing to flat: hold the last, and run them backwards to stand up.

## What's new for us

The rules stay free of the DOM, with time and randomness passed in, so a game can be replayed from its seed and inputs. Keep them off `Math.sin` and the like, which differ between browsers.

- **Tile maps:** mazes written as text, one character to a tile. A test checks that each is closed, that every grub can be reached, and that it has its traps, burrows and ways in.
- **Moving on a grid,** with turns kept for the next corner
- **Finding a path:** breadth-first search is plenty for mazes this small
- **Predators' minds:** each is a few named states, such as wander, stalk, chase and flee, with its sense kept apart from its movement
- **Scent:** a number on each tile that fades
- **Animated sprites:** frames, facing and speed
- **Swipes** for touch

Rocket Rubble has a fixed-step loop, canvas sizing, sprite loading and touch buttons to copy from. Nothing goes into the template or a package until other games need it.

## Order of work

1. **Prototype in plain shapes:** one maze, the kiwi, grubs, two traps, the stoat and the cat. Is it fun to lure something into a trap?
2. Bait and burrows, then the ferret and the possum.
3. The sprite test, then the art.
4. More mazes, difficulty, scoring, and limits in `scores.json`.
5. Sound, touch, the opening screen with its link, screenshots, and a first release.

**If trapping isn't fun:** drop the arming, so that a trap catches whatever crosses it and then resets. If that isn't either, rethink the rules before making art.

## Open questions

- Is trapping needed to finish a night, or only a help?
- Do predators ever fall for bait twice?
- Hand-made mazes, generated ones, or both?
- Is part of the maze ever dark, or is the whole of it always in view?
- Which fruit besides kiwifruit: feijoa, tamarillo, pineapple chunks?
- Grubs, wētā, or grubs with wētā as something rarer?
