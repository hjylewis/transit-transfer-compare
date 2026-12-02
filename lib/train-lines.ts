// Train Tracker route codes and direction codes (trDr).
// trDr "1" and "5" meanings are defined per line by the CTA Train Tracker docs.

export const TRAIN_LINES = {
  Red: {
    name: "Red Line",
    positionsCode: "red",
    dirs: { "1": "Howard", "5": "95th/Dan Ryan" },
  },
  Blue: {
    name: "Blue Line",
    positionsCode: "blue",
    dirs: { "1": "O'Hare", "5": "Forest Park" },
  },
  Brn: {
    name: "Brown Line",
    positionsCode: "brn",
    dirs: { "1": "Kimball", "5": "Loop" },
  },
  G: {
    name: "Green Line",
    positionsCode: "g",
    dirs: { "1": "Harlem/Lake", "5": "Ashland/63rd & Cottage Grove" },
  },
  Org: {
    name: "Orange Line",
    positionsCode: "org",
    dirs: { "1": "Loop", "5": "Midway" },
  },
  P: {
    name: "Purple Line",
    positionsCode: "p",
    dirs: { "1": "Linden", "5": "Howard & Loop" },
  },
  Pink: {
    name: "Pink Line",
    positionsCode: "pink",
    dirs: { "1": "Loop", "5": "54th/Cermak" },
  },
  Y: {
    name: "Yellow Line",
    positionsCode: "y",
    dirs: { "1": "Skokie", "5": "Howard" },
  },
} as const;

export type TrainLine = keyof typeof TRAIN_LINES;
export type TrainDir = "1" | "5";
export const TRAIN_LINE_CODES = Object.keys(TRAIN_LINES) as [
  TrainLine,
  ...TrainLine[],
];
