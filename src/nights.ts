import type { PredatorKind } from './predators.ts';

/** What gets harder from night to night */
export interface Difficulty {
  /** Added to the predators' speeds, in tiles a second */
  readonly faster: number
  /** Before another predator comes for a trapped one */
  readonly awaySeconds: number
  /** Before a sprung trap can be baited again */
  readonly trapSeconds: number
  /** How old a trail the stoat can follow */
  readonly scentSeconds: number
  /** How long the cat rests after a sprint */
  readonly restSeconds: number
  /** How many tiles off the cat can see */
  readonly sight: number
}

export interface Night extends Difficulty {
  readonly map: string
  readonly predators: readonly PredatorKind[]
}

// One more comes on each of the first nights, until all four are there. Later a second of each comes, in the same order.
const ARRIVALS: readonly PredatorKind[] = ['stoat', 'possum', 'cat', 'ferret'];
const FIRST_NIGHT_WITH = 2; // of them
const BURROWS_FROM = 5; // the first night with them
const HARDEST = 10; // nights after all four have come
const SECONDS_FROM = 11; // the night the first of the second ones comes, when the mazes start again

/** Counted from 1. The mazes start again after the last of them. */
export function night (number: number): Night {
  const map = MAPS[(number - 1) % MAPS.length];
  const allHere = ARRIVALS.length - FIRST_NIGHT_WITH + 1;
  const harder = Math.min(1, Math.max(0, number - allHere) / HARDEST);
  const between = (easy: number, hard: number): number => easy + (hard - easy) * harder;
  return {
    map: number < BURROWS_FROM ? map.replace(/B/g, '#') : map,
    predators: [...ARRIVALS.slice(0, FIRST_NIGHT_WITH + number - 1), ...ARRIVALS.slice(0, Math.max(0, number - SECONDS_FROM + 1))],
    faster: between(0, 0.5),
    awaySeconds: between(6, 3),
    trapSeconds: between(10, 16),
    scentSeconds: between(5, 7),
    restSeconds: between(2, 1.2),
    sight: Math.round(between(8, 11))
  };
}

/**
 * # is bush, . is a path with a grub on it, T is a trap, B is a burrow, in the bush beside a
 * path, and K is where the kiwi starts. 1 to 4 are where the predators
 * do, in the order they arrive.
 */
export const MAPS: readonly string[] = [
  // Loops everywhere, and easy ways out
  `
#####################
#2.....#.....#.....1#
#.##.#.#.#.#.#.#.##.#
#....#.........#....#
#.##T#.#######.#.##.#
#.##.............##.#
B....##.##.##.##....B
#.##.#.........#.##.#
#.##.#.#######.#T##.#
#.........K.........#
#.##.##.##.##.##.##.#
#4.................3#
#####################`,
  // Long straights, for the cat
  `
#######B#############
#2........T........1#
#.####.#######.####.#
#.####.#######.####.#
#...................#
#.##.#####.#####.##.#
#.##......K......##.#
#.##.###########.##.#
#.........T.........#
#.####.#######.####.#
#.####.#######.####.#
#4.................3#
#############B#######`,
  // Rooms, one inside another
  `
#####################
#2........T........1#
#.###.#########.###.#
#.#...#...T...#...#.#
#.#.###.#####.###.#.#
B...#...........#...#
#.#.#.#########.#.#.#
#.#...#.......#...#.B
#.###.#.#####.#.###.#
#...#.....K.....#...#
#.#.###.#####.###.#.#
#4.................3#
#####################`,
  // Corners everywhere
  `
#####################
#2.................1#
#.##.##.##T##.##.##.#
#...................#
##.##T##.###.##.##.##
#...................B
#.##.##.##.##.##.##.#
B.........K.........#
##.##.##.###.##.##.##
#...................#
#.##.##.##.##.##.##.#
#4.......T.........3#
#####################`,
  // Straights that go up and down
  `
######B##############
#2.......T.........1#
#.#.##.#.#.#.#.##.#.#
#.#.##.#.#.#.#.##.#.#
#.#....#.#.#.#....#.#
#.#.##T#.....#T##.#.#
#...##.#.#.#.#.##...#
#.#.##...#K#...##.#.#
#.#.##.#.#.#.#.##.#.#
#.#....#.#.#.#....#.#
#.#.##.#.#.#.#.##.#.#
#4.................3#
##############B######`,
  // A ridge through the middle
  `
#####################
#2........#........1#
#.###.###.#.###.###.#
#.#.....#...#.....#.#
#.#.###.##T##.###.#.#
#...#...........#...#
B.#.#.###.###.#.#.#.B
#.#.T.#.......#.T.#.#
#.###.#.#####.#.###.#
#.....#...K...#.....#
#.###.###.#.###.###.#
#4........#........3#
#####################`,
  // Two sides, with few ways between them
  `
#####################
#2......#.T.#......1#
#.#.###.#.#.#.###.#.#
#.#...#...#...#...#.#
#.###.###.#.###.###.#
B.....#...#...#.....#
#.###T#.#####.#T###.#
#.#...#...K...#...#.B
#.#.#####.#.#####.#.#
#.#.....#.#.#.....#.#
#.#.###.#.#.#.###.#.#
#4..###.......###..3#
#####################`,
  // The long way round
  `
########B############
#2.................1#
#.#######.#########.#
#.#.......#.......#.#
#.#.#####.#.#####T#.#
#.#.#.....K...###.#.#
#...#.#####.#.....#.#
#.#.#.......#.###...#
#.#.###.#####.###.#.#
#.#..T....#.......#.#
#.#######.#T#######.#
#4.................3#
############B########`,
  // Few ways out
  `
#####################
#2..#....T......#..1#
#.#.#.####.####T#.#.#
#.#...#.......#...#.#
#.###.#.#####.#.###.#
B...#.#.......#.#...#
###.#.####.####.#.###
#...#.....K.....#...B
#.#####.#####.#####.#
#.....#.......#.....#
#.###.####T####.###.#
#4.................3#
#####################`,
  // Tight at the edges, with one way through the middle
  `
#######B#############
#2....#...T...#....1#
#.###.#.#####.#.###.#
#.#.......#.......#.#
#.#.#.###T#.###.#.#.#
#...#.....#.....#...#
#.#####.#####.#####.#
#.........#.........#
#.###.###.K.###.###.#
#.#...#...#...#...#.#
#.#.###.#####.###.#.#
#4........T........3#
#############B#######`
];
