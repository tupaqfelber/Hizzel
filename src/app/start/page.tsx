"use client";

// /start: the ad landing page. Two layouts drawn at the approved design's
// pixel sizes (phone 390 wide, laptop 1440 wide) and scaled to the window,
// so the animated plan, the cards and the sign-in form always line up.
// Only one layout is rendered: phone below 1024px, laptop from 1024px.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createLoop } from "@/lib/start-loop/engine";
import { TIMELINE } from "@/lib/start-loop/timeline";
import { StartForm } from "@/components/start/start-form";
import { Brand, C, LAPTOP_BUBBLE, PHONE_BUBBLE, Plan, PlanHeader, Tape, ThingsGrid, ThingsHeader, handSvg } from "@/components/start/scene";

const LAPTOP_QUERY = "(min-width: 1024px)";

function useIsLaptop(): boolean | null {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(LAPTOP_QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(LAPTOP_QUERY).matches,
    () => null,
  );
}

/**
 * Draws its children at a fixed design width and scales them to the window
 * width. The frame is at least `minH` design pixels tall, and at least the
 * window's height. Returns the frame element so the loop can drive it.
 */
function ScaledFrame({ width, minH, maxScale, frameRef, children }: { width: number; minH: number; maxScale: number; frameRef: React.RefObject<HTMLDivElement | null>; children: ReactNode }) {
  const [k, setK] = useState<number | null>(null);
  const [frameH, setFrameH] = useState(minH);
  const [outerH, setOuterH] = useState<number | null>(null);

  useLayoutEffect(() => {
    const fit = () => {
      const kk = Math.min(window.innerWidth / width, maxScale);
      setK(kk);
      setFrameH(Math.max(minH, Math.ceil(window.innerHeight / kk)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [width, minH, maxScale]);

  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el || k === null) return;
    const update = () => setOuterH(el.offsetHeight * k);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [k, frameRef]);

  return (
    <div style={{ position: "relative", width: "100%", height: outerH ?? "100dvh", overflow: "hidden", background: C.linen }}>
      <div
        ref={frameRef}
        style={{
          position: "absolute",
          top: 0,
          left: "50%",
          width,
          minHeight: frameH,
          overflow: "hidden",
          background: C.linen,
          color: C.ink,
          transform: `translateX(-50%) scale(${k ?? 1})`,
          transformOrigin: "50% 0",
          visibility: k === null ? "hidden" : "visible",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Runs the 11s loop on the frame, or shows the won't-fit still for reduced motion. */
function useLoop(frameRef: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const loop = createLoop(frame, handSvg);
    if (!loop) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      loop.render((now - t0) / 1000);
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      loop.measure();
      if (reduce.matches) loop.render(TIMELINE.stillAt);
      else raf = requestAnimationFrame(tick);
    };
    start();
    // Card positions move once the fonts land and whenever the window changes.
    document.fonts?.ready.then(() => loop.measure());
    const onResize = () => {
      loop.measure();
      if (reduce.matches) loop.render(TIMELINE.stillAt);
    };
    window.addEventListener("resize", onResize);
    reduce.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      reduce.removeEventListener("change", start);
      loop.destroy();
    };
  }, [frameRef]);
}

function PhonePage() {
  const frameRef = useRef<HTMLDivElement>(null);
  useLoop(frameRef);
  return (
    // The frame is 390 wide; the content ends about 760 down, which leaves
    // room at the bottom of a phone screen for Meta's in-app browser bar.
    <ScaledFrame width={390} minH={790} maxScale={1.2} frameRef={frameRef}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <header style={{ padding: "36px 20px 0" }}>
          <Brand markH={30} namePx={26} headPx={22} gap={8} />
        </header>
        <section aria-label="Floor plan" style={{ marginTop: 12, background: C.dark, padding: "10px 16px 12px" }}>
          <PlanHeader titlePx={16} subPx={9} align="left" />
          <div style={{ display: "flex", justifyContent: "center", marginTop: 6 }}>
            <Plan s={0.45} labelPx={7} bubble={PHONE_BUBBLE} />
          </div>
        </section>
        <section aria-label="My Things" style={{ padding: "10px 16px 0" }}>
          <ThingsHeader logo={20} titlePx={16} subPx={9.5} count={10} />
          <ThingsGrid laptop={false} />
        </section>
        <section
          style={{ position: "relative", zIndex: 1, marginTop: -88, padding: "24px 20px 24px", background: `linear-gradient(to bottom, rgba(245,242,236,0) 0, ${C.linen} 22px)` }}
        >
          <StartForm laptop={false} />
        </section>
      </div>
      <div style={{ position: "absolute", left: -35, top: 9, transform: "rotate(7.5deg)", zIndex: 3 }}>
        <Tape width={460} height={27} fs={10.5} repeat={3} />
      </div>
    </ScaledFrame>
  );
}

function LaptopPage() {
  const frameRef = useRef<HTMLDivElement>(null);
  useLoop(frameRef);
  return (
    <ScaledFrame width={1440} minH={900} maxScale={2} frameRef={frameRef}>
      <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "600px 840px" }}>
        <section style={{ boxSizing: "border-box", padding: "52px 56px 40px", display: "flex", flexDirection: "column" }}>
          <header>
            <Brand markH={44} namePx={38} headPx={40} gap={14} />
          </header>
          <div aria-label="My Things" style={{ marginTop: 28 }}>
            <ThingsHeader logo={28} titlePx={20} subPx={12} count={15} />
            <ThingsGrid laptop />
          </div>
          <div
            style={{ position: "relative", zIndex: 1, margin: "-161px -56px 0", padding: "24px 56px 120px", flex: 1, background: `linear-gradient(to bottom, rgba(245,242,236,0) 0, ${C.linen} 22px)` }}
          >
            <div style={{ maxWidth: 470 }}>
              <StartForm laptop />
            </div>
          </div>
        </section>
        <section aria-label="Floor plan" style={{ boxSizing: "border-box", background: C.dark, padding: "56px 44px 40px", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <PlanHeader titlePx={28} subPx={12} align="right" />
          </div>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 120 }}>
            <Plan s={0.98} labelPx={11} bubble={LAPTOP_BUBBLE} />
          </div>
        </section>
      </div>
      <div style={{ position: "absolute", left: -45, top: 57, transform: "rotate(5.3deg)", zIndex: 3 }}>
        <Tape width={1530} height={40} fs={14} repeat={6} />
      </div>
    </ScaledFrame>
  );
}

export default function StartPage() {
  const laptop = useIsLaptop();
  if (laptop === null) return <div style={{ minHeight: "100dvh", background: C.linen }} />;
  return <main style={{ background: C.linen }}>{laptop ? <LaptopPage /> : <PhonePage />}</main>;
}
