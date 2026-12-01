// The /start landing page loop, as data. Ported unchanged from the approved
// prototype (hizzel-loop-timeline.js): every time, position and pop-up lives
// here, and engine.ts reads it.
// Times are seconds. Positions are item CENTRES in the app's plan centimetres
// (Living Room top-left = 0,0; the Storage room sits above it at y -120..0).

export type PosKey =
  | "bedroomHover"
  | "storage"
  | "sofaHome"
  | "armchairStart"
  | "armchairEnd"
  | "coffeeStart"
  | "coffeeEnd"
  | "bookshelfStart"
  | "bookshelfBedroom";

/** A position key, or "card:Name" for the centre of that card in My Things. */
export type Where = PosKey | `card:${string}`;

export type LoopItem = "Sofa" | "Armchair" | "Coffee Table" | "Bookshelf";

export type Drag = {
  item: LoopItem;
  from: Where;
  to: Where;
  press: number;
  /** [start, end] of a straight drag */
  t?: [number, number];
  /** the Sofa's path: [where, arrive, leave]; it hovers wherever arrive < leave */
  path?: [Where, number, number][];
  start?: number;
  toInventory?: boolean;
};

export type Popup = { lines: [string, string]; t: [number, number]; follow?: boolean };

export const TIMELINE = {
  duration: 11,

  pos: {
    bedroomHover: [590, 180],
    storage: [305, -60],
    sofaHome: [140, 85],
    armchairStart: [300, 82.5],
    armchairEnd: [330, 192.5],
    coffeeStart: [150, 185],
    coffeeEnd: [200, 195],
    bookshelfStart: [50, 265],
    bookshelfBedroom: [690, 255],
  } satisfies Record<PosKey, [number, number]>,

  drags: [
    {
      item: "Sofa",
      from: "card:Sofa",
      to: "sofaHome",
      press: 0.3,
      start: 0.45,
      path: [
        ["bedroomHover", 1.2, 1.7],
        ["storage", 2.3, 3.0],
        ["sofaHome", 3.7, 3.7],
      ],
    },
    { item: "Armchair", from: "armchairStart", to: "armchairEnd", press: 4.0, t: [4.1, 4.85] },
    { item: "Coffee Table", from: "coffeeStart", to: "coffeeEnd", press: 5.3, t: [5.4, 6.15] },
    { item: "Bookshelf", from: "bookshelfStart", to: "bookshelfBedroom", press: 6.55, t: [6.65, 7.85] },
    { item: "Bookshelf", from: "bookshelfBedroom", to: "card:Bookshelf", press: 8.45, t: [8.55, 9.65], toInventory: true },
  ] as Drag[],

  // The won't-fit moment: the Storage room rings in the Sofa's red while it hovers and shakes.
  wontFit: { t: [2.3, 3.0] as [number, number], shakePx: 2 },

  // A placed item flashes its own colour (the app's item-flash: 4px ring peaking at 35%, 0.7s).
  flashDur: 0.7,
  flashRing: 4,

  // Pop-ups: line 1 in DM Serif Display, line 2 in DM Sans. `follow` rides beside the hand;
  // otherwise the pop-up sits at the plan's fixed spot.
  popups: [
    { lines: ["Move from inventory", "to floorplan"], t: [0.35, 2.25], follow: true },
    { lines: ["Won’t fit!", "Try another room"], t: [2.35, 3.0] },
    { lines: ["Move things around", "your floorplan"], t: [4.05, 6.35], follow: true },
    { lines: ["Drag to", "another room"], t: [6.7, 8.4], follow: true },
    { lines: ["Changed your mind?", "Back to inventory"], t: [8.65, 10.35], follow: true },
  ] as Popup[],
  popIn: 0.3,
  popOut: 0.15,
  followOffsetPx: [14, -8] as [number, number],

  hand: { inT: [0, 0.3] as [number, number], outT: [10.4, 10.7] as [number, number], enterFromPx: [0, 40] as [number, number], pressScale: 0.9, pressDur: 0.08 },

  reset: { t: [10.4, 10.95] as [number, number], sofaFade: [10.4, 10.8] as [number, number], bookshelfIn: [10.6, 11.0] as [number, number] },

  lift: { rotate: -4, scale: 1.04 },

  /** The still frame shown when someone prefers reduced motion: the won't-fit moment. */
  stillAt: 2.65,
};
