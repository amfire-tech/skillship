"use client";

/*
 * File:    frontend/src/components/lp/CallbackForm.tsx
 * Purpose: "Prefer a call back?": the second option next to WhatsApp. A short
 *          form (role, name, mobile) that saves a lead for the team to call.
 * Owner:   Navanish
 *
 * Saved through the same /demo-requests/ API as every lead (channel
 * "callback"), so it lands in the CRM and the "Skillship Leads" Sheet with
 * its click ID, keyword and the city the ad reported.
 *
 * Tracking contract (GTM-NT4S9MZF), unchanged from the old form:
 *   - `lead_form_start` on the first tap or keystroke.
 *   - `generate_lead` ONCE per saved lead, only after a 201, with
 *     user_data (phone) for enhanced conversions and transaction_id = lead id.
 *   - One lead per visit: after one form succeeds, every form shows thanks.
 */

import { FormEvent, useEffect, useRef, useState } from "react";
import { CONTACT, ROLES, type Variant } from "./content";
import { pushDataLayer } from "./attribution";
import { readAdContext } from "./useAdContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
const DONE_KEY = "skillship_lead_done";
const DONE_EVENT = "skillship:lead-done";

type Fields = { role: string; roleOther: string; name: string; phone: string; website: string };
const EMPTY: Fields = { role: "", roleOther: "", name: "", phone: "", website: "" };

function cleanPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

const inputBase =
  "h-[52px] w-full rounded-xl border-2 bg-[#fff] px-4 text-base text-[#0F1419] placeholder:text-[#8a929b] focus:border-[#0F1419] focus:outline-none";

function FieldError({ text }: { text?: string }) {
  if (!text) return null;
  return <p className="mt-1.5 text-sm font-medium text-[#b42318]">{text}</p>;
}

export function CallbackForm({ variant, idPrefix }: { variant: Variant; idPrefix: string }) {
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState(false);
  const [done, setDone] = useState<{ name: string; phone: string } | null>(null);
  const started = useRef(false);
  const id = (k: string) => `${idPrefix}-${k}`;

  useEffect(() => {
    const show = () => {
      try {
        const saved = window.sessionStorage.getItem(DONE_KEY);
        if (saved) setDone(JSON.parse(saved) as { name: string; phone: string });
      } catch {
        /* storage blocked or a malformed value */
      }
    };
    show();
    window.addEventListener(DONE_EVENT, show);
    return () => window.removeEventListener(DONE_EVENT, show);
  }, []);

  function set<K extends keyof Fields>(key: K, value: Fields[K]) {
    if (!started.current) {
      started.current = true;
      pushDataLayer({ event: "lead_form_start", form_variant: variant, form_position: idPrefix });
    }
    setFields((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (fields.website) return; // a bot filled the hidden field

    const phone = cleanPhone(fields.phone);
    const e: Partial<Record<keyof Fields, string>> = {};
    if (!fields.role) e.role = "Please choose your role.";
    if (fields.role === "other" && fields.roleOther.trim().length < 2) e.roleOther = "Please type your role.";
    if (fields.name.trim().length < 2) e.name = "Please enter your name.";
    if (!/^[6-9]\d{9}$/.test(phone)) e.phone = "Please enter a 10-digit mobile number.";
    setErrors(e);
    if (Object.keys(e).length > 0) {
      document.getElementById(id(Object.keys(e)[0]))?.focus();
      return;
    }

    setSending(true);
    setServerError(false);
    const ctx = readAdContext();
    const a = ctx.attribution;
    try {
      const res = await fetch(`${API_BASE}/demo-requests/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: "callback",
          principalName: fields.name.trim(),
          phoneNumber: `+91${phone}`,
          // Not asked here: the caller asks school, city and size.
          schoolName: "",
          city: ctx.city === "New Delhi" ? "Delhi" : ctx.city,
          studentRange: "not-asked",
          schoolBoard: "",
          role: fields.role,
          roleOther: fields.role === "other" ? fields.roleOther.trim().slice(0, 100) : "",
          intent: "call-back",
          gclid: a.gclid ?? "",
          gbraid: a.gbraid ?? "",
          wbraid: a.wbraid ?? "",
          utmSource: a.utm_source ?? "",
          utmMedium: a.utm_medium ?? "",
          utmCampaign: a.utm_campaign ?? "",
          utmTerm: a.utm_term ?? "",
          utmContent: a.utm_content ?? "",
          landingPage: a.landing_page ?? `/lp/school-lab?v=${variant}`,
          landingVariant: variant,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const lead = (await res.json()) as { id?: string };

      const key = `skillship_lead_sent_${lead.id ?? Date.now()}`;
      if (!window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, "1");
        pushDataLayer({
          event: "generate_lead",
          lead_id: lead.id,
          transaction_id: lead.id,
          form_variant: variant,
          form_position: idPrefix,
          lead_role: fields.role,
          lead_intent: "call-back",
          user_data: { phone_number: `+91${phone}` },
        });
      }
      const saved = { name: fields.name.trim(), phone };
      window.sessionStorage.setItem(DONE_KEY, JSON.stringify(saved));
      window.dispatchEvent(new Event(DONE_EVENT));
      setDone(saved);
    } catch {
      setServerError(true);
    } finally {
      setSending(false);
    }
  }

  const card = "rounded-2xl bg-[#fff] p-5 text-[#0F1419] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.45)] sm:p-6";

  if (done) {
    return (
      <div className={card} role="status">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2EB6B5]" aria-hidden>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0F1419" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <h3 className="mt-3 [font-family:var(--lp-display)] text-[22px] font-extrabold leading-tight">
          Thank you, {done.name.split(" ")[0]}. We&apos;ll call you.
        </h3>
        <p className="mt-2 text-[16px] leading-relaxed">
          We&apos;ll call <b>+91 {done.phone}</b> {CONTACT.callbackPromise} to fix a day and time for your demo.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={`relative ${card}`} aria-labelledby={id("title")}>
      <h3 id={id("title")} className="[font-family:var(--lp-display)] text-[20px] font-extrabold leading-tight">
        We&apos;ll call you back
      </h3>
      <p className="mt-1 text-[15px] text-[#4A5560]">Three quick details. We call {CONTACT.callbackPromise}.</p>

      <fieldset className="mt-4">
        <legend className="mb-2 text-[15px] font-semibold">I am the</legend>
        <div className="grid grid-cols-2 gap-2">
          {ROLES.map((r, i) => {
            const on = fields.role === r.value;
            return (
              <label
                key={r.value}
                className={`flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border-2 px-2 text-center text-[15px] font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#0F1419] ${
                  on ? "border-[#0F1419] bg-[#0F1419] text-[#fff]" : "border-[#d9d2c3] bg-[#fff] hover:border-[#0F1419]"
                }`}
              >
                <input
                  id={i === 0 ? id("role") : undefined}
                  type="radio"
                  name={id("role")}
                  value={r.value}
                  checked={on}
                  onChange={() => set("role", r.value)}
                  className="sr-only"
                />
                {r.label}
              </label>
            );
          })}
        </div>
        <FieldError text={errors.role} />
        {fields.role === "other" && (
          <div className="mt-2">
            <label htmlFor={id("roleOther")} className="sr-only">Your role</label>
            <input
              id={id("roleOther")}
              placeholder="Type your role, e.g. Coordinator"
              value={fields.roleOther}
              onChange={(e) => set("roleOther", e.target.value)}
              className={`${inputBase} ${errors.roleOther ? "border-[#b42318]" : "border-[#d9d2c3]"}`}
            />
            <FieldError text={errors.roleOther} />
          </div>
        )}
      </fieldset>

      <div className="mt-4">
        <label htmlFor={id("name")} className="mb-1.5 block text-[15px] font-semibold">Your name</label>
        <input
          id={id("name")}
          autoComplete="name"
          value={fields.name}
          onChange={(e) => set("name", e.target.value)}
          aria-invalid={Boolean(errors.name)}
          className={`${inputBase} ${errors.name ? "border-[#b42318]" : "border-[#d9d2c3]"}`}
        />
        <FieldError text={errors.name} />
      </div>

      <div className="mt-4">
        <label htmlFor={id("phone")} className="mb-1.5 block text-[15px] font-semibold">Mobile number</label>
        <div className={`flex h-[52px] items-center rounded-xl border-2 bg-[#fff] focus-within:border-[#0F1419] ${errors.phone ? "border-[#b42318]" : "border-[#d9d2c3]"}`}>
          <span className="pl-4 pr-2 text-base font-semibold text-[#4A5560]" aria-hidden>+91</span>
          <input
            id={id("phone")}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="98765 43210"
            maxLength={14}
            aria-invalid={Boolean(errors.phone)}
            value={fields.phone}
            onChange={(e) => set("phone", e.target.value)}
            className="h-full w-full rounded-r-xl bg-transparent pr-4 text-base text-[#0F1419] placeholder:text-[#8a929b] focus:outline-none"
          />
        </div>
        <FieldError text={errors.phone} />
      </div>

      {/* Honeypot: hidden from people and screen readers; bots fill it. */}
      <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
        <input tabIndex={-1} autoComplete="off" value={fields.website} onChange={(e) => set("website", e.target.value)} />
      </div>

      {serverError && (
        <p className="mt-4 rounded-xl bg-[#fdecea] p-4 text-[15px] leading-relaxed" role="alert">
          Sorry, that didn&apos;t go through. Please try again, or chat with us on WhatsApp.
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="mt-5 flex h-[54px] w-full items-center justify-center rounded-xl bg-[#F39C32] text-[17px] font-extrabold text-[#0F1419] transition-colors hover:bg-[#e58b1f] disabled:opacity-60"
      >
        {sending ? "Sending…" : "Call me back"}
      </button>
      <p className="mt-3 text-center text-[13px] text-[#4A5560]">
        No spam.{" "}
        <a href="/privacy" target="_blank" rel="noopener" className="underline">
          Privacy
        </a>
      </p>
    </form>
  );
}
