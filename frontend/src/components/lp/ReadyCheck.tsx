"use client";

/*
 * File:    frontend/src/components/lp/ReadyCheck.tsx
 * Purpose: "Is your school an AI school yet?" A six-question yes/no check.
 *          The reader answers about their own school, sees a score, and every
 *          "no" is something Skillship fills. Ends with the demo button.
 * Owner:   Navanish
 *
 * Tracking: `ready_check_complete` with the score, once all six are answered.
 */

import { useEffect, useRef, useState } from "react";
import { CHECKS } from "./content";
import { pushDataLayer } from "./attribution";

export function ReadyCheck() {
  const [answers, setAnswers] = useState<(boolean | null)[]>(CHECKS.map(() => null));
  const sent = useRef(false);
  const answered = answers.filter((a) => a !== null).length;
  const yes = answers.filter((a) => a === true).length;
  const complete = answered === CHECKS.length;

  useEffect(() => {
    if (complete && !sent.current) {
      sent.current = true;
      pushDataLayer({ event: "ready_check_complete", ready_score: yes, ready_total: CHECKS.length });
    }
  }, [complete, yes]);

  const pick = (i: number, v: boolean) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)));

  return (
    <div className="rounded-3xl border border-[#e6dfd0] bg-[#fff] p-5 sm:p-8">
      <ol className="divide-y divide-[#efe9dc]">
        {CHECKS.map((c, i) => (
          <li key={c} className="flex items-center justify-between gap-3 py-3">
            <span className="text-[16px] font-semibold leading-snug sm:text-[17px]">
              <span className="mr-2 text-[#a35c10]">{i + 1}.</span>
              {c}
            </span>
            <span className="flex shrink-0 gap-2" role="group" aria-label={c}>
              {[true, false].map((v) => {
                const on = answers[i] === v;
                return (
                  <button
                    key={String(v)}
                    type="button"
                    aria-pressed={on}
                    onClick={() => pick(i, v)}
                    className={`h-11 w-14 rounded-xl border-2 text-[15px] font-bold transition-colors ${
                      on ? (v ? "border-[#1f8f8e] bg-[#1f8f8e] text-[#fff]" : "border-[#0F1419] bg-[#0F1419] text-[#fff]") : "border-[#d9d2c3] bg-[#fff] hover:border-[#0F1419]"
                    }`}
                  >
                    {v ? "Yes" : "No"}
                  </button>
                );
              })}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-5 rounded-2xl bg-[#0F1419] p-5 text-[#fff]" aria-live="polite">
        {complete ? (
          <>
            <p className="[font-family:var(--lp-display)] text-[26px] font-extrabold leading-tight">
              Your school: {yes} of {CHECKS.length}.{" "}
              <span className="[font-family:var(--lp-serif)] font-normal italic text-[#F39C32]">Skillship: {CHECKS.length} of {CHECKS.length}.</span>
            </p>
            <p className="mt-2 text-[16px] text-[#d5d9de]">
              {yes === CHECKS.length
                ? "You're ahead of most schools. A demo shows how to go further."
                : `${CHECKS.length - yes} gap${CHECKS.length - yes === 1 ? "" : "s"} to close. We close all of them, in one plan.`}
            </p>
            <a href="#book" className="mt-4 inline-flex h-[52px] items-center justify-center rounded-xl bg-[#F39C32] px-6 text-[17px] font-extrabold text-[#0F1419]">
              Book a demo to close the gaps →
            </a>
          </>
        ) : (
          <p className="text-[16px] text-[#d5d9de]">
            {answered === 0 ? "Tap Yes or No for each line. Takes 15 seconds." : `${answered} of ${CHECKS.length} answered. Keep going.`}
          </p>
        )}
      </div>
    </div>
  );
}
