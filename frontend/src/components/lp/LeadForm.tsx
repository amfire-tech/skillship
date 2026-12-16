"use client";

/*
 * File:    frontend/src/components/lp/LeadForm.tsx
 * Purpose: The short demo form on the Google Ads landing page, and the
 *          thank-you screen that replaces it after a successful submit.
 * Owner:   Navanish
 *
 * One step: one tap (role) and four fields (name, mobile, school, city).
 * Every field we drop brings more leads; the caller asks the rest.
 *
 * Tracking contract (Google Tag Manager container GTM-NT4S9MZF):
 *   - `generate_lead` fires ONCE per saved lead, only after the backend
 *     returns 201. GTM's "Ads conversion - Demo request" tag listens for it.
 *     It carries user_data (phone) for enhanced conversions.
 *   - `lead_form_start` fires on the first interaction, so we can measure
 *     how many people start the form but don't send it.
 */

import { FormEvent, useEffect, useRef, useState } from "react";
import { CITIES, CONTACT, ROLES, type Variant } from "./content";
import { captureAttribution, pushDataLayer, type Attribution } from "./attribution";

type Fields = { role: string; name: string; phone: string; school: string; city: string; website: string };

const EMPTY: Fields = { role: "", name: "", phone: "", school: "", city: "", website: "" };

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

function cleanPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

const inputBase =
  "h-[52px] w-full rounded-xl border-2 bg-[#fff] px-4 text-base text-[#0F1419] placeholder:text-[#8a929b] focus:border-[#0F1419] focus:outline-none";

function FieldError({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} className="mt-1.5 text-sm font-medium text-[#b42318]">
      {text}
    </p>
  );
}

export function LeadForm({ variant, idPrefix = "lp" }: { variant: Variant; idPrefix?: string }) {
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState(false);
  const [done, setDone] = useState(false);
  const [attribution, setAttribution] = useState<Attribution>({});
  const started = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAttribution(captureAttribution());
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
    if (fields.name.trim().length < 2) e.name = "Please enter your name.";
    if (!/^[6-9]\d{9}$/.test(phone)) e.phone = "Please enter a 10-digit mobile number.";
    if (fields.school.trim().length < 2) e.school = "Please enter your school's name.";
    if (!fields.city) e.city = "Please choose your city.";
    setErrors(e);
    if (Object.keys(e).length > 0) {
      document.getElementById(`${idPrefix}-${Object.keys(e)[0]}`)?.focus();
      return;
    }

    setSending(true);
    setServerError(false);
    try {
      const res = await fetch(`${API_BASE}/demo-requests/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          principalName: fields.name.trim(),
          phoneNumber: `+91${phone}`,
          schoolName: fields.school.trim(),
          city: fields.city,
          // School size is not asked on this page (fewer fields, more leads);
          // the caller confirms it. Stored as the most common band.
          studentRange: "501-1000",
          role: fields.role,
          schoolBoard: variant === "skill-lab" ? "cbse" : "",
          gclid: attribution.gclid ?? "",
          gbraid: attribution.gbraid ?? "",
          wbraid: attribution.wbraid ?? "",
          utmSource: attribution.utm_source ?? "",
          utmMedium: attribution.utm_medium ?? "",
          utmCampaign: attribution.utm_campaign ?? "",
          utmTerm: attribution.utm_term ?? "",
          utmContent: attribution.utm_content ?? "",
          landingPage: attribution.landing_page ?? `/lp/school-lab?v=${variant}`,
          landingVariant: variant,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const lead = (await res.json()) as { id?: string };

      // Count each saved lead once, even if this screen re-renders.
      const key = `skillship_lead_sent_${lead.id ?? Date.now()}`;
      if (!window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, "1");
        pushDataLayer({
          event: "generate_lead",
          lead_id: lead.id,
          form_variant: variant,
          form_position: idPrefix,
          lead_role: fields.role,
          user_data: { phone_number: `+91${phone}` },
        });
      }
      setDone(true);
      requestAnimationFrame(() => boxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
    } catch {
      setServerError(true);
    } finally {
      setSending(false);
    }
  }

  const id = (k: string) => `${idPrefix}-${k}`;

  if (done) {
    return (
      <div ref={boxRef} className="rounded-2xl bg-[#fff] p-6 text-[#0F1419] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.45)]" role="status">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2EB6B5]" aria-hidden>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0F1419" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <h2 className="mt-4 [font-family:var(--lp-display)] text-[26px] font-extrabold leading-tight">
          Thank you, {fields.name.trim().split(" ")[0]}.
        </h2>
        <p className="mt-2 text-[17px] leading-relaxed">
          We&apos;ll call you on <b>+91 {cleanPhone(fields.phone)}</b> {CONTACT.callbackPromise} to fix a time for your demo.
        </p>
        <div className="mt-5 rounded-xl bg-[#FAF4E6] p-4">
          <p className="text-[15px] font-semibold">Save our number so you know it&apos;s us</p>
          <p className="mt-1 [font-family:var(--lp-display)] text-2xl font-extrabold">{CONTACT.phoneDisplay}</p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <a href={CONTACT.phoneHref} className="flex h-[52px] items-center justify-center rounded-xl border-2 border-[#0F1419] font-bold">
            Call us now
          </a>
          <a href={CONTACT.whatsappHref} target="_blank" rel="noopener noreferrer" className="flex h-[52px] items-center justify-center rounded-xl border-2 border-[#0F1419] font-bold">
            WhatsApp
          </a>
        </div>
      </div>
    );
  }

  return (
    <div ref={boxRef}>
      <form
        onSubmit={submit}
        noValidate
        className="relative rounded-2xl bg-[#fff] p-5 text-[#0F1419] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.45)] sm:p-6"
        aria-labelledby={id("title")}
      >
        <h2 id={id("title")} className="[font-family:var(--lp-display)] text-[22px] font-extrabold leading-tight">
          Book a demo for your school
        </h2>
        <p className="mt-1 text-[15px] text-[#4A5560]">Takes 20 seconds. We call you {CONTACT.callbackPromise}.</p>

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
          <FieldError id={id("role-error")} text={errors.role} />
        </fieldset>

        <div className="mt-4">
          <label htmlFor={id("name")} className="mb-1.5 block text-[15px] font-semibold">Your name</label>
          <input id={id("name")} autoComplete="name" value={fields.name} onChange={(e) => set("name", e.target.value)} aria-invalid={Boolean(errors.name)} className={`${inputBase} ${errors.name ? "border-[#b42318]" : "border-[#d9d2c3]"}`} />
          <FieldError id={id("name-error")} text={errors.name} />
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
          <FieldError id={id("phone-error")} text={errors.phone} />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-[1.4fr_1fr]">
          <div>
            <label htmlFor={id("school")} className="mb-1.5 block text-[15px] font-semibold">School name</label>
            <input id={id("school")} autoComplete="organization" value={fields.school} onChange={(e) => set("school", e.target.value)} aria-invalid={Boolean(errors.school)} className={`${inputBase} ${errors.school ? "border-[#b42318]" : "border-[#d9d2c3]"}`} />
            <FieldError id={id("school-error")} text={errors.school} />
          </div>
          <div>
            <label htmlFor={id("city")} className="mb-1.5 block text-[15px] font-semibold">City</label>
            <select id={id("city")} value={fields.city} onChange={(e) => set("city", e.target.value)} aria-invalid={Boolean(errors.city)} className={`${inputBase} px-3 ${errors.city ? "border-[#b42318]" : "border-[#d9d2c3]"}`}>
              <option value="">Choose</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <FieldError id={id("city-error")} text={errors.city} />
          </div>
        </div>

        {/* Honeypot: hidden from people and screen readers; bots fill it. */}
        <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
          <input tabIndex={-1} autoComplete="off" value={fields.website} onChange={(e) => set("website", e.target.value)} />
        </div>

        {serverError && (
          <div className="mt-4 rounded-xl bg-[#fdecea] p-4 text-[15px] leading-relaxed" role="alert">
            Sorry, we couldn&apos;t send your request. Please try again, or call us on{" "}
            <a href={CONTACT.phoneHref} className="font-semibold underline">{CONTACT.phoneDisplay}</a>.
          </div>
        )}

        <button
          type="submit"
          disabled={sending}
          className="mt-5 flex h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#F39C32] text-[18px] font-extrabold text-[#0F1419] shadow-[0_8px_20px_-8px_rgba(243,156,50,0.8)] transition-colors hover:bg-[#e58b1f] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1419]"
        >
          {sending ? "Sending…" : <>Book my demo <span aria-hidden>→</span></>}
        </button>
        <p className="mt-3 text-center text-[13px] text-[#4A5560]">Your details stay with Skillship. No spam.</p>
      </form>
    </div>
  );
}
