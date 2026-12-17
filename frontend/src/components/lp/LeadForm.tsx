"use client";

/*
 * File:    frontend/src/components/lp/LeadForm.tsx
 * Purpose: The demo form on the Google Ads landing page, and the thank-you
 *          screen that replaces it after a successful submit.
 * Owner:   Navanish
 *
 * One step: role, name, mobile, school, city. "Other" opens a box to type
 * in. The heading asks the page's question (deadline / next session) and the
 * button answers it: "Yes, book my demo".
 *
 * WhatsApp: after a lead is saved, the thank-you screen offers "Continue on
 * WhatsApp" with the lead's details already typed in. If the visitor came
 * through the top bar's "WhatsApp us" button, WhatsApp opens by itself.
 * Either way the lead is saved first, so no WhatsApp chat is lost.
 *
 * Tracking contract (Google Tag Manager container GTM-NT4S9MZF):
 *   - `lead_form_start` fires on the first tap or keystroke.
 *   - `generate_lead` fires ONCE per saved lead, only after the backend
 *     returns 201, with user_data (phone) for enhanced conversions and
 *     `transaction_id` = the lead id, so Google never counts a lead twice.
 *   - One lead per visit: once either form succeeds, both show the
 *     thank-you screen (shared through sessionStorage and a window event).
 */

import { FormEvent, useEffect, useRef, useState } from "react";
import { CITIES, CONTACT, QUESTION, ROLES, type Variant } from "./content";
import { captureAttribution, pushDataLayer, type Attribution } from "./attribution";
import { ContactLink, whatsappHref } from "./ContactLink";
import { WA_INTENT_EVENT, WA_INTENT_KEY } from "./WhatsAppFirst";

type Saved = { name: string; phone: string; message: string };

/** The WhatsApp message carrying the lead's own details. */
function leadMessage(f: { name: string; roleLabel: string; school: string; city: string; phone: string; ref: string }) {
  return [
    "Hello Skillship, I'd like to book a demo for my school.",
    `Name: ${f.name} (${f.roleLabel})`,
    `School: ${f.school}, ${f.city}`,
    `Mobile: +91 ${f.phone}`,
    `Ref: ${f.ref}`,
  ].join("\n");
}

type Fields = {
  intent: string;
  role: string;
  roleOther: string;
  name: string;
  phone: string;
  school: string;
  city: string;
  cityOther: string;
  website: string;
};

const EMPTY: Fields = { intent: "", role: "", roleOther: "", name: "", phone: "", school: "", city: "", cityOther: "", website: "" };
const OTHER_CITY = "Other city";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

function cleanPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

const DONE_KEY = "skillship_lead_done";
const DONE_EVENT = "skillship:lead-done";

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
  const [waMessage, setWaMessage] = useState("");
  const [waIntent, setWaIntent] = useState(false);
  const [glow, setGlow] = useState(false);
  const started = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const q = QUESTION[variant];
  const id = (k: string) => `${idPrefix}-${k}`;

  useEffect(() => {
    setAttribution(captureAttribution());
    // If a lead was already sent in this visit (either form), show thanks.
    const showDone = (saved: string | null) => {
      if (!saved) return;
      try {
        const v = JSON.parse(saved) as Saved;
        setFields((f) => ({ ...f, name: v.name, phone: v.phone }));
        setWaMessage(v.message ?? "");
        setDone(true);
      } catch {
        /* ignore a malformed value */
      }
    };
    showDone(window.sessionStorage.getItem(DONE_KEY));
    const onDone = () => showDone(window.sessionStorage.getItem(DONE_KEY));
    window.addEventListener(DONE_EVENT, onDone);

    // "WhatsApp us" in the top bar: remember it, and light up the top form.
    try {
      setWaIntent(window.sessionStorage.getItem(WA_INTENT_KEY) === "1");
    } catch {
      /* storage blocked */
    }
    const onIntent = () => {
      setWaIntent(true);
      if (idPrefix === "hero") {
        setGlow(true);
        window.setTimeout(() => setGlow(false), 2500);
        window.setTimeout(() => document.getElementById(`${idPrefix}-role`)?.focus({ preventScroll: true }), 600);
      }
    };
    window.addEventListener(WA_INTENT_EVENT, onIntent);
    return () => {
      window.removeEventListener(DONE_EVENT, onDone);
      window.removeEventListener(WA_INTENT_EVENT, onIntent);
    };
  }, [idPrefix]);

  function markStarted() {
    if (started.current) return;
    started.current = true;
    pushDataLayer({ event: "lead_form_start", form_variant: variant, form_position: idPrefix });
  }

  function set<K extends keyof Fields>(key: K, value: Fields[K]) {
    markStarted();
    setFields((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (fields.website) return; // a bot filled the hidden field

    const phone = cleanPhone(fields.phone);
    const city = fields.city === OTHER_CITY ? fields.cityOther.trim() : fields.city;
    const e: Partial<Record<keyof Fields, string>> = {};
    if (!fields.role) e.role = "Please choose your role.";
    if (fields.role === "other" && fields.roleOther.trim().length < 2) e.roleOther = "Please type your role.";
    if (fields.name.trim().length < 2) e.name = "Please enter your name.";
    if (!/^[6-9]\d{9}$/.test(phone)) e.phone = "Please enter a 10-digit mobile number.";
    if (fields.school.trim().length < 2) e.school = "Please enter your school's name.";
    if (!fields.city) e.city = "Please choose your city.";
    else if (fields.city === OTHER_CITY && city.length < 2) e.cityOther = "Please type your city.";
    setErrors(e);
    if (Object.keys(e).length > 0) {
      document.getElementById(id(Object.keys(e)[0]))?.focus();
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
          city: city.slice(0, 100),
          // School size and board are not asked on this page (fewer fields,
          // more leads); the caller asks and fills them in.
          studentRange: "not-asked",
          schoolBoard: "",
          role: fields.role,
          roleOther: fields.role === "other" ? fields.roleOther.trim().slice(0, 100) : "",
          intent: fields.intent,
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
          transaction_id: lead.id,
          form_variant: variant,
          form_position: idPrefix,
          lead_role: fields.role,
          lead_intent: fields.intent,
          user_data: { phone_number: `+91${phone}` },
        });
      }
      const roleLabel =
        fields.role === "other" ? fields.roleOther.trim() : ROLES.find((r) => r.value === fields.role)?.label ?? "";
      const message = leadMessage({
        name: fields.name.trim(),
        roleLabel,
        school: fields.school.trim(),
        city,
        phone,
        ref: `L-${(lead.id ?? "").slice(0, 6).toUpperCase()}`,
      });
      const saved: Saved = { name: fields.name.trim(), phone, message };
      window.sessionStorage.setItem(DONE_KEY, JSON.stringify(saved));
      window.dispatchEvent(new Event(DONE_EVENT));
      setWaMessage(message);
      setDone(true);
      // Came through "WhatsApp us": open WhatsApp by itself, after a pause so
      // the conversion tag has time to send. The button below is the backup.
      if (waIntent) {
        pushDataLayer({ event: "whatsapp_redirect", lead_id: lead.id });
        window.setTimeout(() => {
          window.location.href = whatsappHref(message);
        }, 1200);
      }
      requestAnimationFrame(() => boxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
    } catch {
      setServerError(true);
    } finally {
      setSending(false);
    }
  }

  const card = "rounded-2xl bg-[#fff] p-5 text-[#0F1419] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.45)] sm:p-6";

  if (done) {
    return (
      <div ref={boxRef} className={card} role="status">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2EB6B5]" aria-hidden>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0F1419" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <h2 className="mt-4 [font-family:var(--lp-display)] text-[26px] font-extrabold leading-tight">
          Done, {fields.name.trim().split(" ")[0]}. Your demo is booked.
        </h2>
        <p className="mt-2 text-[17px] leading-relaxed">
          We&apos;ll reach you on <b>+91 {cleanPhone(fields.phone)}</b> {CONTACT.callbackPromise} to fix a day and time.
        </p>
        <div className="mt-5 rounded-xl bg-[#FAF4E6] p-4">
          <p className="text-[15px] font-semibold">Save our number so you know it&apos;s us</p>
          <p className="mt-1 [font-family:var(--lp-display)] text-2xl font-extrabold">{CONTACT.phoneDisplay}</p>
        </div>
        <ContactLink
          position="thank_you"
          variant={variant}
          message={waMessage || undefined}
          className="mt-4 flex h-[56px] items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[17px] font-extrabold text-[#0F1419]"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden>
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.4 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.4Z" />
          </svg>
          {waIntent ? "Opening WhatsApp…" : "Continue on WhatsApp"}
        </ContactLink>
        <p className="mt-2 text-center text-[14px] text-[#4A5560]">Your details are already typed in. Just tap Send.</p>
      </div>
    );
  }

  return (
    <div ref={boxRef}>
      <form
        onSubmit={submit}
        noValidate
        className={`relative ${card} transition-shadow duration-300 ${glow ? "ring-4 ring-[#25D366]" : ""}`}
        aria-labelledby={id("title")}
      >
        {waIntent && (
          <p className="mb-3 rounded-xl bg-[#e8f9ef] px-3 py-2 text-[14px] font-semibold text-[#0F1419]">
            Fill this in first. WhatsApp opens right after, with your details ready.
          </p>
        )}
        <h2 id={id("title")} className="[font-family:var(--lp-display)] text-[22px] font-extrabold leading-tight">
          {q.ask}
        </h2>
        <p className="mt-1 text-[15px] text-[#4A5560]">Book a demo. We reach you {CONTACT.callbackPromise}.</p>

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
          {fields.role === "other" && (
            <div className="mt-2">
              <label htmlFor={id("roleOther")} className="sr-only">Your role</label>
              <input
                id={id("roleOther")}
                placeholder="Type your role, e.g. Coordinator"
                value={fields.roleOther}
                onChange={(e) => set("roleOther", e.target.value)}
                aria-invalid={Boolean(errors.roleOther)}
                className={`${inputBase} ${errors.roleOther ? "border-[#b42318]" : "border-[#d9d2c3]"}`}
              />
              <FieldError id={id("roleOther-error")} text={errors.roleOther} />
            </div>
          )}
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
        {fields.city === OTHER_CITY && (
          <div className="mt-2">
            <label htmlFor={id("cityOther")} className="sr-only">Your city</label>
            <input
              id={id("cityOther")}
              autoComplete="address-level2"
              placeholder="Type your city"
              value={fields.cityOther}
              onChange={(e) => set("cityOther", e.target.value)}
              aria-invalid={Boolean(errors.cityOther)}
              className={`${inputBase} ${errors.cityOther ? "border-[#b42318]" : "border-[#d9d2c3]"}`}
            />
            <FieldError id={id("cityOther-error")} text={errors.cityOther} />
          </div>
        )}

        {/* Honeypot: hidden from people and screen readers; bots fill it. */}
        <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
          <input tabIndex={-1} autoComplete="off" value={fields.website} onChange={(e) => set("website", e.target.value)} />
        </div>

        {serverError && (
          <div className="mt-4 rounded-xl bg-[#fdecea] p-4 text-[15px] leading-relaxed" role="alert">
            Sorry, that didn&apos;t go through. Please try again, or{" "}
            <ContactLink position="form_error" variant={variant} className="font-semibold underline">
              message us on WhatsApp
            </ContactLink>
            .
          </div>
        )}

        <button
          type="submit"
          disabled={sending}
          className="mt-5 flex h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#F39C32] text-[18px] font-extrabold text-[#0F1419] shadow-[0_8px_20px_-8px_rgba(243,156,50,0.8)] transition-colors hover:bg-[#e58b1f] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1419]"
        >
          {sending ? "Booking…" : <>Yes, book my demo <span aria-hidden>→</span></>}
        </button>
        <div className="mt-3 flex items-center justify-between text-[13px] text-[#4A5560]">
          <span>Takes 20 seconds.</span>
          <span>
            No spam.{" "}
            <a href="/privacy" target="_blank" rel="noopener" className="underline">
              Privacy
            </a>
          </span>
        </div>
      </form>
    </div>
  );
}
