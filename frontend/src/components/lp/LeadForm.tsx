"use client";

/*
 * File:    frontend/src/components/lp/LeadForm.tsx
 * Purpose: Two-step demo form for the Google Ads landing page, plus the
 *          thank-you screen that replaces it after a successful submit.
 * Owner:   Navanish
 *
 * Step 1 is three taps (role, board, size): cheap to start, and it tells
 * sales who the lead is. Step 2 asks for 4 required fields.
 *
 * Tracking contract (Google Tag Manager container GTM-NT4S9MZF):
 *   - `generate_lead` fires ONCE per saved lead, only after the backend
 *     returns 201. GTM's "Ads conversion - Demo request" tag listens for it.
 *     It carries user_data (phone, email) for enhanced conversions.
 *   - `lead_filtered` fires when a parent / student picks their role. They
 *     are shown another page and never counted as a lead.
 */

import { FormEvent, useEffect, useState } from "react";
import { BOARDS, CITIES, CONTACT, ROLES, SIZES, type Variant } from "./content";
import { captureAttribution, pushDataLayer, type Attribution } from "./attribution";

type Step = 1 | 2 | "done";

type Fields = {
  name: string;
  phone: string;
  school: string;
  city: string;
  email: string;
  whatsapp: boolean;
  website: string; // honeypot: real people never see or fill it
};

const EMPTY: Fields = { name: "", phone: "", school: "", city: "", email: "", whatsapp: false, website: "" };

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

function cleanPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

function ChipGroup({
  label,
  name,
  options,
  value,
  onChange,
  error,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-[15px] font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <label
              key={o.value}
              className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-full border-2 px-4 text-[15px] font-medium transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#0F1419] ${
                on ? "border-[#2EB6B5] bg-[#2EB6B5] text-[#0F1419]" : "border-[#c9c2b4] bg-[#fff] text-[#0F1419] hover:border-[#0F1419]"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={on}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          );
        })}
      </div>
      {error && <p className="mt-1.5 text-sm font-medium text-[#b42318]">{error}</p>}
    </fieldset>
  );
}

function TextField({
  id,
  label,
  optional,
  error,
  ...rest
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="mt-4">
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">
        {label} {optional && <span className="font-normal text-[#4A5560]">(optional)</span>}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`h-[52px] w-full rounded-xl border-2 bg-[#fff] px-4 text-base text-[#0F1419] placeholder:text-[#8a929b] focus:border-[#0F1419] focus:outline-none ${
          error ? "border-[#b42318]" : "border-[#c9c2b4]"
        }`}
        {...rest}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-[#b42318]">
          {error}
        </p>
      )}
    </div>
  );
}

export function LeadForm({ variant }: { variant: Variant }) {
  const [step, setStep] = useState<Step>(1);
  const [role, setRole] = useState("");
  const [board, setBoard] = useState("");
  const [size, setSize] = useState("");
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState(false);
  const [attribution, setAttribution] = useState<Attribution>({});

  useEffect(() => {
    setAttribution(captureAttribution());
  }, []);

  const isNonBuyer = role === "parent-student";

  function pickRole(v: string) {
    setRole(v);
    setErrors((e) => ({ ...e, role: "" }));
    if (v === "parent-student") pushDataLayer({ event: "lead_filtered", lead_role: v, form_variant: variant });
  }

  function next() {
    const e: Record<string, string> = {};
    if (!role) e.role = "Please choose who you are.";
    if (!board) e.board = "Please choose your board.";
    if (!size) e.size = "Please choose your school size.";
    setErrors(e);
    if (Object.keys(e).length === 0 && !isNonBuyer) {
      setStep(2);
      pushDataLayer({ event: "lead_form_step2", form_variant: variant });
      // Bring the start of step 2 into view and put the cursor in the first field.
      requestAnimationFrame(() => {
        document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" });
        document.getElementById("lp-name")?.focus({ preventScroll: true });
      });
    }
  }

  function set<K extends keyof Fields>(key: K, value: Fields[K]) {
    setFields((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (fields.website) return; // bot filled the hidden field

    const phone = cleanPhone(fields.phone);
    const e: Record<string, string> = {};
    if (fields.name.trim().length < 2) e.name = "Please enter your name.";
    if (!/^[6-9]\d{9}$/.test(phone)) e.phone = "Please enter a 10-digit mobile number.";
    if (fields.school.trim().length < 2) e.school = "Please enter your school's name.";
    if (!fields.city) e.city = "Please choose your city.";
    if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()))
      e.email = "Please check this email address, or leave it empty.";
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSending(true);
    setServerError(false);
    const email = fields.email.trim().toLowerCase();
    try {
      const res = await fetch(`${API_BASE}/demo-requests/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          principalName: fields.name.trim(),
          phoneNumber: `+91${phone}`,
          schoolName: fields.school.trim(),
          city: fields.city,
          emailAddress: email,
          studentRange: size,
          schoolBoard: board,
          role,
          whatsappOptIn: fields.whatsapp,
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
          lead_role: role,
          lead_board: board,
          user_data: {
            phone_number: `+91${phone}`,
            ...(email ? { email } : {}),
          },
        });
      }
      setStep("done");
      document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setServerError(true);
    } finally {
      setSending(false);
    }
  }

  if (step === "done") {
    return (
      <div className="rounded-2xl border border-[#e6dfd0] bg-[#fff] p-5 shadow-[0_2px_16px_rgba(15,20,25,0.08)] sm:p-6" role="status">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2EB6B5] text-[#0F1419]" aria-hidden>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <h2 className="mt-4 text-2xl font-extrabold leading-tight">Thank you, {fields.name.trim().split(" ")[0]}.</h2>
        <p className="mt-2 text-[17px] leading-relaxed">
          We&apos;ll call you on <b>+91 {cleanPhone(fields.phone)}</b> {CONTACT.callbackPromise} to fix a time for your demo.
        </p>
        <p className="mt-4 text-[15px] font-semibold">Save our number so you know it&apos;s us:</p>
        <p className="text-xl font-extrabold">{CONTACT.phoneDisplay}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <a href={CONTACT.phoneHref} className="flex h-[52px] items-center justify-center rounded-xl border-2 border-[#0F1419] font-bold">
            Call us now
          </a>
          <a href={CONTACT.whatsappHref} target="_blank" rel="noopener noreferrer" className="flex h-[52px] items-center justify-center rounded-xl border-2 border-[#0F1419] font-bold">
            WhatsApp
          </a>
        </div>
        <ol className="mt-5 space-y-1 border-t border-[#e6dfd0] pt-4 text-[15px] text-[#4A5560]">
          <li>1. We call you and understand your school.</li>
          <li>2. We fix a time for your demo.</li>
          <li>3. You get a written plan for your school.</li>
        </ol>
      </div>
    );
  }

  return (
    <form
      onSubmit={step === 2 ? submit : (e) => { e.preventDefault(); next(); }}
      noValidate
      className="relative rounded-2xl border border-[#e6dfd0] bg-[#fff] p-5 shadow-[0_2px_16px_rgba(15,20,25,0.08)] sm:p-6"
      aria-labelledby="form-title"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="form-title" className="text-xl font-extrabold leading-tight">Book a demo for your school</h2>
        <span className="shrink-0 text-sm font-medium text-[#4A5560]">Step {step} of 2</span>
      </div>

      {step === 1 && (
        <>
          <ChipGroup label="You are the" name="role" options={ROLES} value={role} onChange={pickRole} error={errors.role} />
          {isNonBuyer ? (
            <div className="mt-4 rounded-xl bg-[#FAF4E6] p-4 text-[15px] leading-relaxed">
              This page is for schools. For classes and workshops for your child, please see{" "}
              <a href="/workshops" className="font-semibold underline underline-offset-2">our workshops</a>.
            </div>
          ) : (
            <>
              <ChipGroup label="Board" name="board" options={BOARDS} value={board} onChange={(v) => { setBoard(v); setErrors((e) => ({ ...e, board: "" })); }} error={errors.board} />
              <ChipGroup label="Students" name="size" options={SIZES} value={size} onChange={(v) => { setSize(v); setErrors((e) => ({ ...e, size: "" })); }} error={errors.size} />
              <button type="submit" className="mt-5 h-[52px] w-full rounded-xl bg-[#F39C32] text-[17px] font-extrabold text-[#0F1419] hover:bg-[#e58b1f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1419]">
                Next
              </button>
            </>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <TextField id="lp-name" label="Your name" autoComplete="name" value={fields.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />
          <div className="mt-4">
            <label htmlFor="lp-phone" className="mb-1.5 block text-[15px] font-semibold">Mobile number</label>
            <div className={`flex h-[52px] items-center rounded-xl border-2 bg-[#fff] focus-within:border-[#0F1419] ${errors.phone ? "border-[#b42318]" : "border-[#c9c2b4]"}`}>
              <span className="pl-4 pr-2 text-base font-semibold text-[#4A5560]" aria-hidden>+91</span>
              <input
                id="lp-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98765 43210"
                maxLength={14}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "lp-phone-error" : undefined}
                value={fields.phone}
                onChange={(e) => set("phone", e.target.value)}
                className="h-full w-full rounded-r-xl bg-transparent pr-4 text-base text-[#0F1419] placeholder:text-[#8a929b] focus:outline-none"
              />
            </div>
            {errors.phone && <p id="lp-phone-error" className="mt-1.5 text-sm font-medium text-[#b42318]">{errors.phone}</p>}
          </div>
          <TextField id="lp-school" label="School name" autoComplete="organization" value={fields.school} onChange={(e) => set("school", e.target.value)} error={errors.school} />
          <div className="mt-4">
            <label htmlFor="lp-city" className="mb-1.5 block text-[15px] font-semibold">City</label>
            <select
              id="lp-city"
              value={fields.city}
              onChange={(e) => set("city", e.target.value)}
              aria-invalid={Boolean(errors.city)}
              className={`h-[52px] w-full rounded-xl border-2 bg-[#fff] px-3 text-base text-[#0F1419] focus:border-[#0F1419] focus:outline-none ${errors.city ? "border-[#b42318]" : "border-[#c9c2b4]"}`}
            >
              <option value="">Choose your city</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {errors.city && <p className="mt-1.5 text-sm font-medium text-[#b42318]">{errors.city}</p>}
          </div>
          <TextField id="lp-email" label="Email" optional type="email" autoComplete="email" inputMode="email" value={fields.email} onChange={(e) => set("email", e.target.value)} error={errors.email} />

          {/* Honeypot: hidden from people and screen readers; bots fill it. */}
          <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
            <label htmlFor="lp-website">Website</label>
            <input id="lp-website" tabIndex={-1} autoComplete="off" value={fields.website} onChange={(e) => set("website", e.target.value)} />
          </div>

          <label className="mt-4 flex min-h-[44px] cursor-pointer items-start gap-3 text-[15px] leading-snug">
            <input type="checkbox" checked={fields.whatsapp} onChange={(e) => set("whatsapp", e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#2EB6B5]" />
            You can message me on WhatsApp about the demo.
          </label>

          {serverError && (
            <div className="mt-4 rounded-xl bg-[#fdecea] p-4 text-[15px] leading-relaxed text-[#0F1419]" role="alert">
              Sorry, we couldn&apos;t send your request. Please try again, or call us on{" "}
              <a href={CONTACT.phoneHref} className="font-semibold underline">{CONTACT.phoneDisplay}</a>.
            </div>
          )}

          <button type="submit" disabled={sending} className="mt-5 h-[52px] w-full rounded-xl bg-[#F39C32] text-[17px] font-extrabold text-[#0F1419] hover:bg-[#e58b1f] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1419]">
            {sending ? "Sending…" : "Book my demo"}
          </button>
          <p className="mt-3 text-center text-sm text-[#4A5560]">
            We&apos;ll call you {CONTACT.callbackPromise}. Your details stay with Skillship.
          </p>
          <button type="button" onClick={() => setStep(1)} className="mt-2 w-full py-2 text-sm font-semibold text-[#4A5560] underline underline-offset-2">
            Back
          </button>
        </>
      )}
    </form>
  );
}
