// The /start landing page loop: the engine. Reads TIMELINE and moves the real
// elements of one rendered scene. render(t) is a pure function of time, so the
// loop can play, pause or show a still frame. Ported from the approved
// prototype (hizzel-loop.js).
//
// Markup it expects inside `frame`:
//   [data-plan]  with data-s, data-hand, data-fs1, data-fs2, data-pad, data-bw, data-bx, data-by
//   [data-item="Name"] blocks inside it (with data-color), [data-room="Storage"],
//   [data-card="Name"] cards anywhere in the frame.
import { TIMELINE as TL, type Drag, type LoopItem, type Where } from "./timeline";

type Pt = [number, number];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const backOut = (x: number) => {
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp2 = (p: Pt, q: Pt, k: number): Pt => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
const bump = (ph: number) => (ph <= 0 || ph >= 1 ? 0 : ph < 0.35 ? ph / 0.35 : 1 - (ph - 0.35) / 0.65);
const BLACK = "#141414";
const YELLOW = "#eab42d";
const endOf = (g: Drag) => (g.path ? g.path[g.path.length - 1][1] : g.t![1]);

type ItemRef = { el: HTMLElement; w: number; h: number; color: string; home: Pt };
type ItemState = { c: Pt; lift: number; op: number; sc: number; flash: number };

export type LoopScene = { render: (t: number) => void; measure: () => void; destroy: () => void };

export function createLoop(frame: HTMLElement, handSvg: (h: number) => string): LoopScene | null {
  const plan = frame.querySelector<HTMLElement>("[data-plan]");
  const storage = plan?.querySelector<HTMLElement>('[data-room="Storage"]');
  if (!plan || !storage) return null;
  const d = plan.dataset;
  const s = Number(d.s);
  const handH = Number(d.hand);
  const fs1 = Number(d.fs1);
  const fs2 = Number(d.fs2);
  const pad = Number(d.pad);
  const bw = Number(d.bw);
  const cm = (p: Pt): Pt => [p[0] * s, (p[1] + 120) * s];

  const items = {} as Record<LoopItem, ItemRef>;
  plan.querySelectorAll<HTMLElement>("[data-item]").forEach((el) => {
    const w = parseFloat(el.style.width);
    const h = parseFloat(el.style.height);
    const ref = { el, w, h, color: el.dataset.color ?? "#000000", home: [parseFloat(el.style.left) + w / 2, parseFloat(el.style.top) + h / 2] as Pt };
    items[el.dataset.item as LoopItem] = ref;
    el.style.zIndex = "5";
  });
  const cards: Record<string, HTMLElement> = {};
  frame.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
    cards[el.dataset.card!] = el;
  });

  // The hand and the pop-up live in the plan's coordinate space.
  const hand = document.createElement("div");
  hand.setAttribute("aria-hidden", "true");
  const handW = (handH * 40) / 52;
  hand.style.cssText = "position:absolute;left:0;top:0;z-index:20;pointer-events:none;transform-origin:34.4% 3.8%;will-change:transform";
  hand.innerHTML = handSvg(handH);
  plan.appendChild(hand);

  const bub = document.createElement("div");
  bub.setAttribute("aria-hidden", "true");
  const bxy = cm([Number(d.bx), Number(d.by)]);
  bub.style.cssText = `position:absolute;left:${bxy[0]}px;top:${bxy[1]}px;z-index:21;pointer-events:none;transform-origin:0% 100%`;
  bub.innerHTML = `<div style="position:relative;box-sizing:border-box;padding:${pad}px ${Math.round(pad * 1.4)}px;border:${bw}px solid ${BLACK};border-radius:${Math.round(pad * 1.6)}px;background:${YELLOW};box-shadow:${bw + 1}px ${bw + 2}px 0 ${BLACK}">
<div data-l1 style="font:400 ${fs1}px/1 var(--font-dm-serif-display),Georgia,serif;color:${BLACK};white-space:nowrap"></div>
<div data-l2 style="margin-top:${Math.round(fs2 * 0.35)}px;font:500 ${fs2}px/1.2 var(--font-dm-sans),sans-serif;color:${BLACK};white-space:nowrap"></div>
<svg width="${fs1}" height="${fs1}" viewBox="0 0 20 20" aria-hidden="true" style="position:absolute;left:${-Math.round(fs1 * 0.55)}px;bottom:${-Math.round(fs1 * 0.45)}px;overflow:visible"><path d="M20 2 L2 18 L13 4 Z" fill="${YELLOW}" stroke="${BLACK}" stroke-width="${(bw * 0.8).toFixed(1)}" stroke-linejoin="round"/></svg>
<svg width="${Math.round(fs1 * 1.2)}" height="${Math.round(fs1 * 1.2)}" viewBox="0 0 24 24" aria-hidden="true" style="position:absolute;right:${-Math.round(fs1 * 0.9)}px;top:${-Math.round(fs1 * 0.8)}px" fill="none" stroke="${BLACK}" stroke-width="2.4" stroke-linecap="round"><path d="M4 14l4 -3"/><path d="M10 9l1 -6"/><path d="M14 11l6 -4"/></svg></div>`;
  plan.appendChild(bub);
  const l1 = bub.querySelector<HTMLElement>("[data-l1]")!;
  const l2 = bub.querySelector<HTMLElement>("[data-l2]")!;
  let shownPopup = -1;

  // Card centres and the frame's edges, in plan coordinates (measured, so they follow the real layout).
  let cardC: Record<string, Pt> = {};
  let bounds = [0, 0, 1e4, 1e4];
  function measure() {
    const pr = plan!.getBoundingClientRect();
    const zoom = pr.width / plan!.offsetWidth || 1;
    cardC = {};
    for (const k in cards) {
      const r = cards[k].getBoundingClientRect();
      cardC[k] = [(r.left + r.width / 2 - pr.left) / zoom, (r.top + r.height * 0.4 - pr.top) / zoom];
    }
    const fr = frame.getBoundingClientRect();
    bounds = [(fr.left - pr.left) / zoom, (fr.top - pr.top) / zoom, (fr.right - pr.left) / zoom, (fr.bottom - pr.top) / zoom];
  }
  measure();
  const P = (key: Where): Pt => (key.startsWith("card:") ? cardC[key.slice(5)] ?? [0, 0] : cm(TL.pos[key as keyof typeof TL.pos] as Pt));

  function itemState(name: LoopItem, t: number): ItemState {
    const it = items[name];
    const st: ItemState = { c: it.home, lift: 0, op: 1, sc: 1, flash: 0 };
    const ds = TL.drags.filter((g) => g.item === name);
    if (name === "Sofa") {
      const g = ds[0];
      if (t < g.press) {
        st.op = 0;
        return st;
      }
      let prev = P(g.from);
      let prevT = g.start!;
      let c: Pt = prev;
      if (t < g.start!) {
        st.sc = lerp(0.6, 1, backOut(seg(t, g.press, g.start!)));
      } else {
        for (const [key, arrive, leave] of g.path!) {
          const p = P(key);
          if (t < arrive) {
            c = lerp2(prev, p, inOut(seg(t, prevT, arrive)));
            break;
          }
          c = [p[0], p[1]];
          if (t < leave) {
            if (key === "storage") c[0] += Math.sin(t * 2 * Math.PI * 11) * TL.wontFit.shakePx * (s / 0.45) * 0.5;
            break;
          }
          prev = p;
          prevT = leave;
        }
      }
      st.c = c;
      const e = endOf(g);
      st.lift = t < e ? 1 : 1 - seg(t, e, e + 0.1);
      st.flash = bump((t - e) / TL.flashDur);
      st.op = 1 - seg(t, TL.reset.sofaFade[0], TL.reset.sofaFade[1]);
      return st;
    }
    let c = it.home;
    for (const g of ds) {
      const [a, b] = g.t!;
      if (t < g.press) break;
      const from = P(g.from);
      const to = P(g.to);
      if (t < a) {
        c = from;
        st.lift = seg(t, g.press, g.press + 0.1);
      } else if (t < b) {
        c = lerp2(from, to, inOut(seg(t, a, b)));
        st.lift = 1;
      } else {
        c = to;
        st.lift = 1 - seg(t, b, b + 0.1);
        if (g.toInventory) {
          const k = seg(t, b, b + 0.15);
          st.op = 1 - k;
          st.sc = 1 - 0.5 * k;
        } else st.flash = bump((t - b) / TL.flashDur);
      }
    }
    st.c = c;
    const r = TL.reset;
    if (t >= r.t[0] && name !== "Bookshelf") st.c = lerp2(c, it.home, inOut(seg(t, r.t[0], r.t[1])));
    if (name === "Bookshelf" && t >= r.bookshelfIn[0]) {
      st.c = it.home;
      st.op = seg(t, r.bookshelfIn[0], r.bookshelfIn[1]);
      st.sc = 1;
      st.lift = 0;
    }
    return st;
  }

  function pointer(t: number): { c: Pt; press: number } {
    const H = TL.hand;
    const ds = TL.drags;
    const first = P(ds[0].from);
    if (t < ds[0].press) {
      const k = inOut(seg(t, H.inT[0], H.inT[1]));
      return { c: [first[0] + H.enterFromPx[0] * (1 - k), first[1] + H.enterFromPx[1] * (1 - k)], press: 0 };
    }
    for (let i = 0; i < ds.length; i++) {
      const g = ds[i];
      const end = endOf(g);
      const next = ds[i + 1];
      if (t <= end) return { c: itemState(g.item, t).c, press: clamp((t - g.press) / H.pressDur) };
      if (next && t < next.press) {
        const rel = clamp((t - end) / H.pressDur);
        return { c: lerp2(P(g.to), P(next.from), inOut(seg(t, end + 0.08, next.press - 0.02))), press: 1 - rel };
      }
    }
    const last = ds[ds.length - 1];
    return { c: P(last.to), press: 1 - clamp((t - endOf(last)) / H.pressDur) };
  }

  function render(time: number) {
    const t = ((time % TL.duration) + TL.duration) % TL.duration;
    for (const name of ["Sofa", "Armchair", "Coffee Table", "Bookshelf"] as LoopItem[]) {
      const it = items[name];
      if (!it) continue;
      const st = itemState(name, t);
      const k = st.lift;
      it.el.style.left = `${st.c[0] - it.w / 2}px`;
      it.el.style.top = `${st.c[1] - it.h / 2}px`;
      it.el.style.opacity = String(st.op);
      it.el.style.visibility = st.op <= 0.001 ? "hidden" : "visible";
      it.el.style.zIndex = k > 0 ? "15" : "5";
      it.el.style.transform = `rotate(${(TL.lift.rotate * k).toFixed(2)}deg) scale(${(st.sc * (1 + (TL.lift.scale - 1) * k)).toFixed(3)})`;
      const sh: string[] = [];
      if (k > 0) sh.push(`0 ${10 * k}px ${24 * k}px rgba(0,0,0,${0.5 * k})`);
      if (st.flash > 0) sh.push(`0 0 0 ${(TL.flashRing * st.flash).toFixed(2)}px ${rgba(it.color, 0.65)}`);
      it.el.style.boxShadow = sh.join(",") || "none";
    }
    // Won't fit: the Storage room rings in the Sofa's red.
    const wf = TL.wontFit.t;
    const on = t >= wf[0] && t < wf[1];
    const ring = on ? 4 * (0.8 + 0.2 * Math.sin(t * 2 * Math.PI * 3)) * seg(t, wf[0], wf[0] + 0.1) * (1 - seg(t, wf[1] - 0.1, wf[1])) : 0;
    storage!.style.boxShadow = ring > 0 ? `0 0 0 ${ring.toFixed(2)}px rgba(138,32,24,0.65)` : "none";
    storage!.style.borderColor = ring > 0 ? "rgba(240,237,230,0.85)" : "rgba(240,237,230,0.4)";
    // Cards: the Sofa card fades while it's dragged; the Bookshelf card flashes when it comes home.
    const sd = TL.drags[0];
    const se = endOf(sd);
    if (cards.Sofa) cards.Sofa.style.opacity = String(t < sd.press ? 1 : t < se ? lerp(1, 0.3, seg(t, sd.press, sd.press + 0.1)) : lerp(0.3, 1, seg(t, se, se + 0.15)));
    const bd = TL.drags[4];
    const fb = bump((t - bd.t![1]) / TL.flashDur);
    if (cards.Bookshelf && items.Bookshelf) cards.Bookshelf.style.boxShadow = fb > 0 ? `0 0 0 ${(TL.flashRing * fb).toFixed(2)}px ${rgba(items.Bookshelf.color, 0.65)}` : "none";
    // Hand.
    const H = TL.hand;
    const ptr = pointer(t);
    const hop = t < H.inT[1] ? seg(t, H.inT[0], H.inT[1]) : 1 - seg(t, H.outT[0], H.outT[1]);
    hand.style.left = `${ptr.c[0] - handW * 0.344}px`;
    hand.style.top = `${ptr.c[1] - handH * 0.038}px`;
    hand.style.opacity = String(hop);
    hand.style.transform = `rotate(-18deg) scale(${(1 - (1 - H.pressScale) * ptr.press).toFixed(3)})`;
    // Pop-up.
    let idx = -1;
    let sc = 0;
    let op = 0;
    TL.popups.forEach((p, i) => {
      if (t >= p.t[0] && t < p.t[1] + TL.popOut) {
        idx = i;
        if (t < p.t[1]) {
          const k = seg(t, p.t[0], p.t[0] + TL.popIn);
          sc = lerp(0.6, 1, backOut(k));
          op = clamp(k * 3);
        } else {
          const k = seg(t, p.t[1], p.t[1] + TL.popOut);
          sc = 1 - 0.15 * k;
          op = 1 - k;
        }
      }
    });
    if (idx !== shownPopup && idx >= 0) {
      l1.textContent = TL.popups[idx].lines[0];
      l2.textContent = TL.popups[idx].lines[1];
      shownPopup = idx;
    }
    if (idx >= 0) {
      if (TL.popups[idx].follow) {
        const k = (s / 0.45) * 0.9;
        const bwid = bub.offsetWidth;
        const bhei = bub.offsetHeight;
        const m = 8;
        const x = clamp(ptr.c[0] + TL.followOffsetPx[0] * k, bounds[0] + m, bounds[2] - bwid - m - 12);
        const y = clamp(ptr.c[1] + TL.followOffsetPx[1] * k - bhei, bounds[1] + m + 10, bounds[3] - bhei - m);
        bub.style.left = `${x}px`;
        bub.style.top = `${y}px`;
      } else {
        bub.style.left = `${bxy[0]}px`;
        bub.style.top = `${bxy[1]}px`;
      }
    }
    bub.style.opacity = String(op);
    bub.style.visibility = op <= 0.001 ? "hidden" : "visible";
    bub.style.transform = `rotate(-4deg) scale(${sc.toFixed(3)})`;
  }

  function destroy() {
    hand.remove();
    bub.remove();
  }

  return { render, measure, destroy };
}
