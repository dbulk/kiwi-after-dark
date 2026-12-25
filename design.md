# Design notes

What the game is meant to be, and how to get there. **Decided** is settled. **Proposed** is a starting point, to be changed by what the prototype shows.

## Decided

- You are a kiwi, out at night in a maze of New Zealand bush, eating what you find and staying away from predators.
- The predators are introduced species that threaten kiwi: stoat, ferret, feral cat and possum.
- The mazes are full of grubs to eat. Each predator has a food it can't resist: egg for the stoat, fish for the cat, kiwifruit for the possum and a meat pie for the ferret. Pavlova is rare, the top prize, and draws them all.
- Food goes in the traps. Without it a trap does nothing.
- The opening screen can link to [Predator Free 2050](https://www.doc.govt.nz/nature/pests-and-threats/predator-free-2050/). It's a plain link: no logo, and nothing to suggest that the Department of Conservation is behind the game.
- Sprites are made outside this repo. Everything has to be recognizable at the size it's played.

## Proposed rules

**The kiwi is always prey.** Nothing turns the chase around. You get rid of a predator by leading it somewhere.

- **Goal:** eat all the grubs in the maze to finish the night. The score and lives carry over to the next.
- **Nights:** the first has the stoat and the possum, the cat comes on the second and the ferret on the third. The mazes start again on the eleventh, when a second stoat comes, then a second possum, cat and ferret, one a night, up to eight on the fourteenth. From the fourth to the thirteenth they also get harder each night: faster, back sooner, with a longer trail for the stoat, a shorter rest and longer sight for the cat, and traps that take longer to reset. The stoat on a trail always stays a little slower than the kiwi. The ten mazes are made by hand. `nights.ts` has all of it.
- **Moving:** along the paths, a tile at a time underneath, drawn smoothly. A turn pressed a little early is kept until the next corner.
- **Traps:** boxes at fixed spots. Running through one while carrying food baits it. It draws and catches only the predators that like that food, and the others walk through. A sprung trap needs time before it can be baited again.
- **Coming back:** a caught predator is replaced after a while by another from the edge of the maze, a little faster.
- **Food:** you carry one piece, to put in a trap or eat for points. Only food for the predators in the maze turns up, and only two pieces a night for each of them, so nobody can leave the last grub and collect points for ever. Pavlova is smelled from furthest away.
- **Burrows:** two in each maze from the fifth night, in the bush at its edge. The kiwi runs into one and out of the other, still going the same way, as they're on opposite edges. There's no key for it. No predator can use them, or see or smell through them.
- **Lives:** three, to start with.

| Predator | How it hunts | How you beat it | Looks |
|---|---|---|---|
| Stoat | follows your scent trail, which fades | bait a trap with egg, or lead the trail through one that has it | small, chestnut, black tail tip |
| Ferret | patrols, straight from one place to the next | bait a trap with a meat pie | larger, pale, dark mask |
| Feral cat | waits, crouches when it sees you down a path, then sprints straight and has to rest | get round a corner, bait a trap with fish, or have it sprint over one that has it | tall ears, long tail, eyes that shine |
| Possum | wanders, slowly | bait a trap with kiwifruit | round, bushy tail, big ears |

The stoat and ferret are the two most easily confused, so they differ in size, brightness and movement as well as color.

**Tone:** a little spooky, never gory. A caught predator is boxed up and gone. The kiwi is startled and runs off.

## Look and sound

- One look, at night, whatever the page's color scheme. Moonlight and shadow set the mood, but paths, predators and traps stay easy to see.
- The mazes, characters, layout and sounds are our own: ferns, logs, streams and roots for walls, not plain lines, and no pen of predators in the middle.
- Night sounds, made as tones to start with: rustles, a kiwi's call, a trap snapping shut.
- Nothing is told by color or sound alone.

## Size

- Desktop first: judge the maze, art and controls in a desktop window, with a keyboard. Phones need work of their own later, perhaps with their own mazes. Swipes work in the meantime.
- The bush is drawn in code, by `bush.ts`, and is different each night: ferns, beech forest, manuka in flower, flax swamp and pohutukawa by the sea, and then round again. The paths stay about as bright in all of them, so that the animals and grubs stand out as well.
- Every maze is 21 tiles wide and 13 high, to fill a desktop window.
- Characters are drawn about one and a half tiles across, over the edges of the path.
- The score and lives need a strip beside or above the maze.

## Sprites

Sizes are a first guess, at 32 px to a tile.

| Sprite | Size | Frames |
|---|---|---|
| Kiwi | 64×64 | walk 8, up 8, down 8, peck 5 (made); startled, if a hop in code isn't enough |
| Stoat | 64×64 | walk 8, up 8, down 8 (made) |
| Cat | 64×64 | walk 8, up 8, down 8, crouch 6, crouch up 1, crouch down 1 (made) |
| Ferret | 64×64 | walk 8, up 8, down 8 (made) |
| Possum | 64×64 | walk 8, up 8, down 8 (made) |
| Trap | 32×32 | idle, armed, sprung (made, drawn in code) |
| Burrow | 32×32 | 1 (made) |
| Grub | 16×16 | 1 (made, drawn in code) |
| Egg, fish, kiwifruit, pavlova | 32×32 | 1 each (made, the egg drawn in code) |
| Meat pie | 32×32 | 1 (made) |

- PNG with a clear background. Characters face right, and are mirrored to face left. Going up and down needs a back and a front view, as a side view throughout looked wrong in the maze. The views come from one turnaround image of eight, such as `art/kiwi-rotate.png`. The walks were generated from those views, such as `art/kiwi-up-walk.png`, except one. The first frame of each sheet is the one for standing still. The ferret's from the front is made in code from one view, mirrored on every other step. The cat's from the front is at an angle, so every other walk through it is mirrored, and it goes back and forth. The stoat's from behind lost the black end of its tail, which was painted back in. It starts from the straight view in `art/stoat-rotate-2.png`, as a walk keeps the angle of the view it's made from.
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
- Is part of the maze ever dark, or is the whole of it always in view?
