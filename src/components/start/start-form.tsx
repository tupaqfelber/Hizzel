"use client";

// The /start sign-in: the same two-step email code flow as /login (same
// Supabase email, same 8 digit code), restyled for the ad landing page.
// UTM tags from the ad are kept with the new account (user_metadata) and
// sent to PostHog with the code request.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { IconDeviceLaptop } from "@tabler/icons-react";
import { usePostHog } from "posthog-js/react";
import { createClient } from "@/lib/supabase/client";
import { C, SANS, SERIF } from "./scene";

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

// Same as /login: the Supabase SDK reports some 5xx responses as the
// literal string "{}", so show something readable instead.
function readableAuthError(message: string): string {
  if (message === "{}") {
    return "Something went wrong sending that. Please try again in a moment.";
  }
  return message;
}

function readUtms(): Record<string, string> {
  const params = new URLSearchParams(window.location.search);
  const out: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const v = params.get(key);
    if (v) out[key] = v.slice(0, 200);
  }
  return out;
}

export function StartForm({ laptop }: { laptop: boolean }) {
  const router = useRouter();
  const supabase = createClient();
  const posthog = usePostHog();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const utms = useRef<Record<string, string>>({});
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    utms.current = readUtms();
  }, []);
  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  async function handleSendCode(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      // Saved on the account only when this creates it (a new sign-up).
      options: Object.keys(utms.current).length ? { data: { ...utms.current, signup_page: "/start" } } : { data: { signup_page: "/start" } },
    });
    setLoading(false);
    if (error) {
      setError(readableAuthError(error.message));
      return;
    }
    posthog?.capture("start code requested", { ...utms.current, page: "/start" });
    setCode("");
    setStep("code");
  }

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) {
      setLoading(false);
      setError(readableAuthError(error.message));
      return;
    }
    if (data.user) posthog?.identify(data.user.id, { email: data.user.email });
    // As on /login: middleware sends anyone not yet onboarded to /welcome.
    router.push("/");
  }

  const h = laptop ? 52 : 44;
  const gap = laptop ? 10 : 8;
  const notePx = laptop ? 14 : 12.5;
  const smallPx = laptop ? 12.5 : 11;
  const row: CSSProperties = { display: "flex", flexDirection: laptop ? "row" : "column", gap };
  const input: CSSProperties = {
    boxSizing: "border-box",
    ...(laptop ? { flex: 1, minWidth: 0 } : { width: "100%" }),
    height: h,
    border: 0,
    borderRadius: 11,
    background: C.field,
    padding: "0 16px",
    // 16px stops iOS zooming in on focus.
    font: `400 16px ${SANS}`,
    color: C.ink,
    outline: "none",
  };
  const button: CSSProperties = {
    boxSizing: "border-box",
    ...(laptop ? {} : { width: "100%" }),
    height: h,
    padding: "0 24px",
    border: 0,
    borderRadius: 12,
    background: C.ink,
    font: `500 ${laptop ? 16 : 15}px ${SANS}`,
    color: C.linen,
    whiteSpace: "nowrap",
    cursor: "pointer",
    opacity: loading ? 0.6 : 1,
  };
  const small: CSSProperties = { margin: "4px 0 0", font: `400 ${smallPx}px/1.35 ${SANS}`, color: C.muted };
  const errorEl = error && (
    <p role="alert" style={{ ...small, marginTop: gap, color: "#b91c1c" }}>
      {error}
    </p>
  );
  const junk = <p style={small}>Can&rsquo;t see it? Check your junk folder.</p>;

  if (step === "email") {
    return (
      <form onSubmit={handleSendCode} style={{ position: "relative", margin: 0 }}>
        <label htmlFor="start-email" className="sr-only">
          Email
        </label>
        <div style={row}>
          <input
            id="start-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="placeholder:text-[#8a8378]"
            style={input}
          />
          <button type="submit" disabled={loading} style={button}>
            {loading ? "Sending…" : "Send me a code"}
          </button>
        </div>
        {errorEl}
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: gap + 4 }}>
          <IconDeviceLaptop size={notePx + 5} color={C.ink} stroke={1.8} aria-hidden="true" />
          <p style={{ margin: 0, font: `500 ${notePx}px/1.35 ${SANS}`, color: C.ink }}>Best on your laptop. We&rsquo;ll email you a code.</p>
        </div>
        {junk}
      </form>
    );
  }

  return (
    <form onSubmit={handleVerifyCode} style={{ position: "relative", margin: 0 }}>
      <h2 style={{ margin: 0, font: `400 ${laptop ? 26 : 20}px/1.1 ${SERIF}`, color: C.ink }}>Check your email</h2>
      <p style={{ margin: `4px 0 ${gap + 2}px`, font: `400 ${notePx}px/1.35 ${SANS}`, color: C.ink, overflowWrap: "anywhere" }}>
        We sent a code to {email}.
      </p>
      <label htmlFor="start-code" className="sr-only">
        Code
      </label>
      <div style={row}>
        <input
          ref={codeRef}
          id="start-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="12345678"
          maxLength={8}
          className="placeholder:text-[#8a8378]"
          style={{ ...input, letterSpacing: "0.2em" }}
        />
        <button type="submit" disabled={loading} style={button}>
          {loading ? "Verifying…" : "Verify code"}
        </button>
      </div>
      {errorEl}
      <p style={{ ...small, marginTop: gap + 2 }}>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setStep("email");
          }}
          style={{ padding: 0, border: 0, background: "none", font: "inherit", color: "inherit", textDecoration: "underline", cursor: "pointer" }}
        >
          Use a different email
        </button>
      </p>
      {junk}
    </form>
  );
}
