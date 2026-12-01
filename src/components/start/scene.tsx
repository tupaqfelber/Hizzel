// The /start landing page's static pieces, drawn at the approved canvas
// design's pixel sizes: the floor plan, My Things cards, the tape banner,
// the brand header and the pointing hand. The loop engine
// (src/lib/start-loop/engine.ts) animates the plan and cards via their
// data attributes.
import Image from "next/image";
import { memo, type ComponentType } from "react";
import { IconArmchair, IconArrowRight, IconBulb, IconCube, IconTable } from "@tabler/icons-react";

export const C = {
  linen: "#f5f2ec",
  ink: "#2c2a25",
  card: "#edeae2",
  field: "#eae7df",
  dark: "#1e1c16",
  darkInk: "#f0ede6",
  tool: "#b0ada6",
  muted: "#5c544a",
  yellow: "#eab42d",
  kraft: "#e4d7ac",
  black: "#141414",
};
export const SANS = "var(--font-dm-sans), sans-serif";
export const SERIF = "var(--font-dm-serif-display), Georgia, serif";

type Cat = "Seating" | "Armchair" | "Tables" | "Shelving" | "Lighting" | "Beds" | "Storage" | "Boxes" | "Appliances" | "Other";
// [pastel, bold]. Every item on the landing page has its own colour, so the
// Armchair takes the Appliances grey blue rather than matching the Sofa.
const CAT: Record<Cat, [string, string]> = {
  Seating: ["#e7c3b8", "#8a2018"],
  Armchair: ["#d6dedf", "#6e8088"],
  Tables: ["#c3d2de", "#14407a"],
  Shelving: ["#dec0ce", "#7a2e4e"],
  Lighting: ["#ead3ac", "#b07820"],
  Beds: ["#d6c9de", "#4a2e78"],
  Storage: ["#c0d6d0", "#155a4e"],
  Boxes: ["#e4d7ac", "#a07c10"],
  Appliances: ["#d6dedf", "#6e8088"],
  Other: ["#dad3c7", "#5c544a"],
};

type Thing = { name: string; cat: Cat; w: number; d: number; photo?: string; icon?: ComponentType<{ size?: number; color?: string; stroke?: number }> };
const THINGS: Thing[] = [
  { name: "Sofa", cat: "Seating", w: 200, d: 90, photo: "sofa" },
  { name: "Armchair", cat: "Armchair", w: 80, d: 85, icon: IconArmchair },
  { name: "Coffee Table", cat: "Tables", w: 100, d: 50, photo: "coffee-table" },
  { name: "Bookshelf", cat: "Shelving", w: 80, d: 30, photo: "bookshelf" },
  { name: "Floor Lamp", cat: "Lighting", w: 30, d: 30, icon: IconBulb },
  { name: "Bed Frame", cat: "Beds", w: 160, d: 200, photo: "bed" },
  { name: "Wardrobe", cat: "Storage", w: 120, d: 60, photo: "wardrobe" },
  { name: "Desk", cat: "Tables", w: 120, d: 60, icon: IconTable },
  { name: "Moving Box", cat: "Boxes", w: 45, d: 45, photo: "moving-box" },
  { name: "Table Lamp", cat: "Lighting", w: 20, d: 20, icon: IconBulb },
];
const THINGS_LAPTOP: Thing[] = [
  ...THINGS,
  { name: "Bedside Table", cat: "Tables", w: 40, d: 40, photo: "bedside-table" },
  { name: "Dining Table", cat: "Tables", w: 140, d: 80, photo: "dining-table" },
  { name: "Fridge", cat: "Appliances", w: 60, d: 65, photo: "fridge" },
  { name: "Storage Cabinet", cat: "Storage", w: 50, d: 35, photo: "storage-cabinet" },
  { name: "Mirror", cat: "Other", w: 50, d: 70, icon: IconCube },
];

// Floor plan in the app's centimetres. Storage sits above the Living Room,
// 150 x 120: too small for the 200 x 90 sofa.
const ROOMS: [string, number, number, number, number][] = [
  ["Storage", 230, -120, 150, 120],
  ["Living Room", 0, 0, 400, 350],
  ["Bedroom", 400, 0, 350, 300],
];
const PLACED: [string, Cat, number, number, number, number][] = [
  ["Armchair", "Armchair", 260, 40, 80, 85],
  ["Coffee Table", "Tables", 100, 160, 100, 50],
  ["Bookshelf", "Shelving", 10, 250, 80, 30],
  ["Floor Lamp", "Lighting", 320, 250, 30, 30],
  ["Bed Frame", "Beds", 430, 30, 160, 200],
  ["Wardrobe", "Storage", 610, 20, 120, 60],
  ["Sofa", "Seating", 40, 40, 200, 90],
];
const PLAN_W = 750;
const PLAN_H = 470;
const PLAN_TOP = -120;

export type Bubble = { x: number; y: number; fs1: number; fs2: number; pad: number; bw: number; hand: number };
export const PHONE_BUBBLE: Bubble = { x: 420, y: -140, fs1: 19, fs2: 11.5, pad: 7, bw: 2.5, hand: 46 };
export const LAPTOP_BUBBLE: Bubble = { x: 425, y: -150, fs1: 34, fs2: 17, pad: 13, bw: 3, hand: 86 };

export const Plan = memo(function Plan({ s, labelPx, bubble }: { s: number; labelPx: number; bubble: Bubble }) {
  const P = (x: number, y: number) => [x * s, (y - PLAN_TOP) * s];
  const label = { whiteSpace: "nowrap", font: `500 ${labelPx}px/1.2 ${SANS}`, color: "rgba(255,255,255,0.85)" } as const;
  return (
    <div
      data-plan=""
      data-s={s}
      data-hand={bubble.hand}
      data-fs1={bubble.fs1}
      data-fs2={bubble.fs2}
      data-pad={bubble.pad}
      data-bw={bubble.bw}
      data-bx={bubble.x}
      data-by={bubble.y}
      aria-hidden="true"
      style={{ position: "relative", width: PLAN_W * s, height: PLAN_H * s, flexShrink: 0 }}
    >
      {ROOMS.map(([name, x, y, w, d]) => {
        const [l, t] = P(x, y);
        return (
          <div
            key={name}
            data-room={name}
            style={{ position: "absolute", left: l, top: t, width: w * s, height: d * s, boxSizing: "border-box", border: "1.5px solid rgba(240,237,230,0.4)", borderRadius: 2, background: "rgba(30,28,22,0.92)" }}
          >
            <div style={{ ...label, position: "absolute", top: 3, left: 4, letterSpacing: "0.06em", textTransform: "uppercase" }}>{name}</div>
          </div>
        );
      })}
      {PLACED.map(([name, cat, x, y, w, d]) => {
        const [l, t] = P(x, y);
        const fits = w * s > name.length * labelPx * 0.55 + 8;
        return (
          <div
            key={name}
            data-item={name}
            data-color={CAT[cat][1]}
            style={{
              position: "absolute",
              left: l,
              top: t,
              width: w * s,
              height: d * s,
              boxSizing: "border-box",
              display: "flex",
              alignItems: "flex-end",
              overflow: "hidden",
              border: `1px solid ${C.dark}`,
              borderRadius: 3,
              background: CAT[cat][1],
              padding: "2px 4px",
              // The Sofa starts in My Things; the engine brings it onto the plan.
              opacity: name === "Sofa" ? 0 : 1,
            }}
          >
            <span style={label}>{fits ? name : ""}</span>
          </div>
        );
      })}
    </div>
  );
});

function Card({ t, w, namePx, dimPx }: { t: Thing; w: number; namePx: number; dimPx: number }) {
  const [pastel] = CAT[t.cat];
  const tray = Math.max(16, Math.round(w * 0.2));
  const Icon = t.icon;
  return (
    <div data-card={t.name} style={{ position: "relative", flexShrink: 0, width: w, overflow: "hidden", borderRadius: 10, background: C.card }}>
      <div style={{ position: "relative", display: "flex", width: w, height: Math.round(w / 0.7), alignItems: "center", justifyContent: "center", background: pastel }}>
        {t.photo ? (
          <Image src={`/demo/things/${t.photo}.jpg`} alt="" fill sizes={`${w * 2}px`} style={{ objectFit: "cover" }} />
        ) : Icon ? (
          <Icon size={Math.round(w * 0.3)} color="rgba(44,42,37,0.4)" stroke={2} />
        ) : null}
      </div>
      <div style={{ borderTop: "1px solid rgba(44,42,37,0.06)", padding: `${Math.round(w * 0.07)}px ${Math.round(w * 0.09)}px ${Math.round(w * 0.09)}px` }}>
        <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", font: `500 ${namePx}px/1.3 ${SANS}`, color: C.ink }}>{t.name}</div>
        <div style={{ font: `400 ${dimPx}px/1.3 ${SANS}`, color: C.muted }}>
          {t.w}×{t.d}
        </div>
      </div>
      <div
        aria-hidden="true"
        style={{ position: "absolute", top: 4, right: 4, display: "flex", width: tray, height: tray, alignItems: "center", justifyContent: "center", borderRadius: 9999, background: "rgba(44,42,37,0.08)" }}
      >
        <IconArrowRight size={Math.round(tray * 0.55)} color="#8a8378" stroke={2.4} />
      </div>
    </div>
  );
}

export const ThingsGrid = memo(function ThingsGrid({ laptop }: { laptop: boolean }) {
  const list = laptop ? THINGS_LAPTOP : THINGS;
  const w = laptop ? 90 : 56;
  return (
    <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: `repeat(5, ${w}px)`, gap: laptop ? 8 : 6, marginTop: laptop ? 12 : 8 }}>
      {list.map((t) => (
        <Card key={t.name} t={t} w={w} namePx={laptop ? 12 : 9} dimPx={laptop ? 11 : 8} />
      ))}
    </div>
  );
});

export function Mark({ h, alt = "" }: { h: number; alt?: string }) {
  const w = Math.round(h * 0.786);
  return <Image src="/start/hizzel-mark.png" alt={alt} width={w} height={h} style={{ width: w, height: h }} priority />;
}

export function Brand({ markH, namePx, headPx, gap }: { markH: number; namePx: number; headPx: number; gap: number }) {
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: Math.round(markH * 0.3) }}>
        <Mark h={markH} />
        <p style={{ margin: 0, font: `400 ${namePx}px/1 ${SERIF}`, letterSpacing: "-0.015em", color: C.ink }}>Hizzel</p>
      </div>
      <h1 style={{ margin: `${gap}px 0 0`, font: `400 ${headPx}px/1.08 ${SERIF}`, letterSpacing: "-0.01em", color: C.ink }}>
        Plan your new home before you move.{" "}
        <span style={{ background: `linear-gradient(transparent 58%, ${C.yellow} 58%, ${C.yellow} 92%, transparent 92%)` }}>See what fits.</span>
      </h1>
    </>
  );
}

export function ThingsHeader({ logo, titlePx, subPx, count }: { logo: number; titlePx: number; subPx: number; count: number }) {
  return (
    <div aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <Mark h={logo} />
      <div>
        <div style={{ font: `400 ${titlePx}px/1 ${SERIF}`, letterSpacing: "-0.3px", color: C.ink }}>My Things</div>
        <div style={{ marginTop: 3, font: `400 ${subPx}px/1.2 ${SANS}`, color: C.muted }}>{count} things · Hizzel Now</div>
      </div>
    </div>
  );
}

export function PlanHeader({ titlePx, subPx, align }: { titlePx: number; subPx: number; align: "left" | "right" }) {
  return (
    <div aria-hidden="true" style={{ textAlign: align }}>
      <div style={{ font: `400 ${titlePx}px/1 ${SERIF}`, letterSpacing: "-0.3px", color: C.darkInk }}>Hizzel New</div>
      <div style={{ marginTop: 3, font: `400 ${subPx}px/1.2 ${SANS}`, color: C.tool }}>Ground floor</div>
    </div>
  );
}

/** The kraft tape banner, with torn ends. */
export function Tape({ width, height, fs, repeat }: { width: number; height: number; fs: number; repeat: number }) {
  const h = height;
  const n = 8;
  const zig = (x0: number, sign: number) => Array.from({ length: n + 1 }, (_, i) => [x0 + sign * (i % 2 === 0 ? 0 : h * 0.09), (h * i) / n]);
  const poly = [...zig(0, 1).reverse(), ...zig(width, -1)].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const text = Array(repeat).fill("TRY HIZZEL FREE FOR 7 DAYS").join("  ✦  ");
  return (
    <div style={{ position: "relative", width, height: h, flexShrink: 0 }}>
      <svg width={width} height={h} aria-hidden="true" style={{ position: "absolute", left: 0, top: 0 }}>
        <polygon points={poly} fill={C.kraft} />
        <rect x={0} y={h * 0.1} width={width} height={Math.max(1, h * 0.035)} fill="#d6c78f" />
        <rect x={0} y={h * 0.865} width={width} height={Math.max(1, h * 0.035)} fill="#d6c78f" />
      </svg>
      <p
        style={{
          position: "relative",
          margin: 0,
          height: h,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          whiteSpace: "nowrap",
          font: `500 ${fs}px/1 ${SANS}`,
          letterSpacing: "0.1em",
          color: C.black,
        }}
      >
        {text}
      </p>
    </div>
  );
}

/** The tutorial pointer (index finger up, thumb flat against it), as an SVG string for the engine. */
export function handSvg(h: number): string {
  const w = Math.round((h * 40) / 52);
  const s =
    '<rect x="9" y="2" width="9.5" height="30" rx="4.75"/>' +
    '<rect x="17.5" y="17" width="7.5" height="15" rx="3.75"/>' +
    '<rect x="24" y="19" width="7" height="14" rx="3.5"/>' +
    '<rect x="30" y="22" width="6" height="12" rx="3"/>' +
    '<rect x="7" y="23" width="29" height="25" rx="8"/>' +
    '<rect x="4.5" y="22" width="7" height="17" rx="3.5"/>';
  return (
    `<svg width="${w}" height="${h}" viewBox="0 0 40 52" aria-hidden="true" style="display:block;overflow:visible">` +
    `<g transform="translate(1.5 3)" fill="rgba(0,0,0,0.35)">${s}</g>` +
    `<g fill="${C.black}" stroke="${C.black}" stroke-width="5" stroke-linejoin="round">${s}</g>` +
    `<g fill="${C.linen}">${s}</g>` +
    `<g fill="none" stroke="${C.black}" stroke-width="1.6" stroke-linecap="round"><path d="M11.5 26v9"/><path d="M24.5 23v5"/><path d="M30.5 25v5"/></g></svg>`
  );
}
