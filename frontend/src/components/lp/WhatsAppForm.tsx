"use client";

/*
 * File:    frontend/src/components/lp/WhatsAppForm.tsx
 * Purpose: The small box between "Chat on WhatsApp" and WhatsApp: name, mobile
 *          and school. "WhatsApp us" saves the lead and opens the chat.
 * Owner:   Navanish
 *
 * Kept as light as possible: three fields the browser can fill in by itself,
 * Enter moves to the next one, and nobody is asked twice in a visit. It sits
 * near the top on phones so the keyboard never covers the button.
 *
 * WhatsApp opens in the same tap, without waiting for the server: phones block
 * a window that opens later. The lead is kept on the phone until it is saved.
 */

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { CONTACT, type Details, type Variant } from "./content";
import { WhatsAppIcon } from "./WhatsAppButton";
import { chatHref, cleanPhone, onOpenForm, resendUnsent, saveLead, trackChatOpen } from "./whatsapp";

// The number last: it is the most private, and easier to give after two easy ones.
const FIELDS = ["name", "school", "phone"] as const;
type Field = (typeof FIELDS)[number];
const EMPTY: Details = { name: "", phone: "", school: "" };
const CALLBACK_DONE_KEY = "skillship_lead_done"; // CallbackForm.tsx

const LABEL: Record<Field, string> = { name: "Your name", phone: "Mobile number", school: "School name" };
const WRONG: Record<Field, string> = {
  name: "Please enter your name.",
  phone: "Please enter a 10-digit mobile number.",
  school: "Please enter your school's name.",
};

function isRight(field: Field, value: string) {
  return field === "phone" ? /^[6-9]\d{9}$/.test(cleanPhone(value)) : value.trim().length >= 2;
}

export function WhatsAppForm({ variant }: { variant: Variant }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [button, setButton] = useState("");
  const [fields, setFields] = useState<Details>(EMPTY);
  const [wrong, setWrong] = useState<Partial<Record<Field, boolean>>>({});
  const [website, setWebsite] = useState("");
  const [sent, setSent] = useState<Details | null>(null);

  useEffect(
    () =>
      onOpenForm((from) => {
        setButton(from);
        setWrong({});
        try {
          // Asked for a call back earlier: don't ask name and mobile again.
          const known = JSON.parse(window.sessionStorage.getItem(CALLBACK_DONE_KEY) ?? "null") as Partial<Details> | null;
          if (known) setFields((f) => ({ ...f, name: f.name || (known.name ?? ""), phone: f.phone || (known.phone ?? "") }));
        } catch {
          /* storage blocked */
        }
        dialog.current?.showModal();
        // Straight to typing: without this the focus lands on the close button.
        dialog.current?.querySelector<HTMLInputElement>("#wa-name")?.focus();
        document.documentElement.style.overflow = "hidden";
      }),
    []
  );

  useEffect(() => {
    const onShow = () => document.visibilityState === "visible" && resendUnsent();
    onShow();
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("online", resendUnsent);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("online", resendUnsent);
      document.documentElement.style.overflow = "";
    };
  }, []);

  const input = (field: Field) => dialog.current?.querySelector<HTMLInputElement>(`#wa-${field}`);

  function onEnter(e: KeyboardEvent<HTMLInputElement>, field: Field) {
    if (e.key !== "Enter") return;
    const next = FIELDS.slice(FIELDS.indexOf(field) + 1).find((f) => !fields[f].trim());
    if (!next) return; // all filled in: Enter sends
    e.preventDefault();
    input(next)?.focus();
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (website) return; // a bot filled the hidden field
    const bad = FIELDS.filter((f) => !isRight(f, fields[f]));
    setWrong(Object.fromEntries(bad.map((f) => [f, true])));
    if (bad.length > 0) {
      input(bad[0])?.focus();
      return;
    }
    const details: Details = {
      name: fields.name.trim().slice(0, 200),
      phone: cleanPhone(fields.phone),
      school: fields.school.trim().slice(0, 200),
    };
    saveLead(details, variant);
    trackChatOpen(button);
    setSent(details);
    const href = chatHref(variant, details);
    const chat = window.open(href, "_blank");
    if (chat) chat.opener = null;
    else window.location.href = href; // pop-ups blocked
  }

  const row = (field: Field) =>
    `flex h-[52px] items-center rounded-xl border-2 bg-[#fff] focus-within:border-[#0F1419] ${wrong[field] ? "border-[#b42318]" : "border-[#d9d2c3]"}`;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="wa-title"
      onClose={() => {
        document.documentElement.style.overflow = "";
      }}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
      className="mx-auto mb-auto mt-3 max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-[420px] overflow-y-auto rounded-2xl bg-[#fff] p-0 text-[#0F1419] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] backdrop:bg-[#0F1419]/70 sm:mt-auto"
    >
      <div className="relative p-5">
        <button
          type="button"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full text-[26px] leading-none text-[#4A5560] hover:bg-[#f3eee2]"
        >
          ×
        </button>

        {sent ? (
          <div role="status">
            <h2 id="wa-title" className="pr-10 [font-family:var(--lp-display)] text-[21px] font-extrabold leading-tight">
              Thank you, {sent.name.split(" ")[0]}. Now tap Send in WhatsApp.
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#4A5560]">Your message is ready there. If WhatsApp didn&apos;t open, tap below.</p>
            <a
              href={chatHref(variant, sent)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[18px] font-extrabold text-[#0F1419] hover:bg-[#1ebe5a]"
            >
              <WhatsAppIcon className="h-6 w-6" />
              Open WhatsApp
            </a>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="wa-title" className="pr-10 [font-family:var(--lp-display)] text-[21px] font-extrabold leading-tight">
              Get the right plan for your school
            </h2>
            <p className="mt-1 text-[14px] text-[#4A5560]">We reply {CONTACT.callbackPromise}.</p>

            {FIELDS.map((field) => (
              <div key={field} className="mt-3">
                <label htmlFor={`wa-${field}`} className="sr-only">
                  {LABEL[field]}
                </label>
                <div className={row(field)}>
                  {field === "phone" && (
                    <span className="pl-4 text-base font-semibold text-[#4A5560]" aria-hidden>
                      +91
                    </span>
                  )}
                  <input
                    id={`wa-${field}`}
                    name={field}
                    type={field === "phone" ? "tel" : "text"}
                    inputMode={field === "phone" ? "numeric" : undefined}
                    autoComplete={field === "phone" ? "tel-national" : field === "name" ? "name" : "organization"}
                    autoCapitalize={field === "phone" ? undefined : "words"}
                    enterKeyHint={field === FIELDS[FIELDS.length - 1] ? "go" : "next"}
                    maxLength={field === "phone" ? 16 : 200}
                    placeholder={LABEL[field]}
                    value={fields[field]}
                    aria-invalid={Boolean(wrong[field])}
                    aria-describedby={wrong[field] ? `wa-${field}-error` : undefined}
                    onKeyDown={(e) => onEnter(e, field)}
                    onChange={(e) => {
                      // Autofill may bring its own +91; the box already shows one.
                      const typed = e.target.value;
                      const value = field === "phone" && cleanPhone(typed).length === 10 ? cleanPhone(typed) : typed;
                      setFields((f) => ({ ...f, [field]: value }));
                      setWrong((w) => ({ ...w, [field]: false }));
                    }}
                    className={`h-full w-full rounded-xl bg-transparent pr-4 text-base text-[#0F1419] placeholder:text-[#6b7480] focus:outline-none ${field === "phone" ? "pl-2" : "pl-4"}`}
                  />
                </div>
                {wrong[field] && (
                  <p id={`wa-${field}-error`} className="mt-1 text-sm font-medium text-[#b42318]">
                    {WRONG[field]}
                  </p>
                )}
              </div>
            ))}

            {/* Honeypot: hidden from people and screen readers; bots fill it. */}
            <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
              <input name="wa-leave-empty" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>

            <button
              type="submit"
              className="mt-3 flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[18px] font-extrabold text-[#0F1419] transition-colors hover:bg-[#1ebe5a]"
            >
              <WhatsAppIcon className="h-6 w-6" />
              WhatsApp us
            </button>
            <p className="mt-2 text-center text-[13px] text-[#4A5560]">
              100+ schools work with Skillship. No spam.{" "}
              <a href="/privacy" target="_blank" rel="noopener" className="underline">
                Privacy
              </a>
            </p>
          </form>
        )}
      </div>
    </dialog>
  );
}
