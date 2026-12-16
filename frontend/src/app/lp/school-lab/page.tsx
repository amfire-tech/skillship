/*
 * File:    frontend/src/app/lp/school-lab/page.tsx
 * Purpose: Google Ads landing page for school decision makers.
 *          /lp/school-lab?v=skill-lab  → CBSE Composite Skill Lab ad group
 *          /lp/school-lab?v=lab        → robotics, AI and STEM lab ad group (default)
 * Owner:   Navanish
 *
 * One page, one job: a demo request from a principal, owner, trustee or
 * director. Deliberately outside the (public) route group, so it has no
 * menu, no site footer and no floating widgets: every extra link is an exit.
 * Hidden from search engines; it exists only for paid traffic.
 */

import type { Metadata } from "next";
import Image from "next/image";
import { LeadForm } from "@/components/lp/LeadForm";
import { StickyCta } from "@/components/lp/StickyCta";
import { ContactLink } from "@/components/lp/ContactLink";
import {
  APP_TILES,
  CONTACT,
  FAQ,
  GETS,
  HERO,
  LOGOS,
  PCB_STEPS,
  PROOF_CHIPS,
  STEPS,
  toVariant,
  type Variant,
} from "@/components/lp/content";

export const metadata: Metadata = {
  title: "Book a demo: robotics, AI and STEM labs for schools",
  description:
    "Skillship sets up the lab in your school, places a trained trainer on campus and runs the classes. Book a demo for your school.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/lp/school-lab" },
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[26px] font-extrabold leading-tight tracking-[-0.01em] sm:text-[32px]">{children}</h2>;
}

function SkillLabBlock() {
  return (
    <section className="px-5 py-12 sm:py-16" aria-labelledby="csl-title">
      <div className="mx-auto max-w-3xl rounded-2xl border-2 border-[#0F1419] bg-[#fff] p-6 sm:p-8">
        <h2 id="csl-title" className="text-[24px] font-extrabold leading-tight sm:text-[30px]">
          Ready for CBSE&apos;s Composite Skill Lab
        </h2>
        <p className="mt-3 text-[17px] leading-relaxed">
          CBSE circular Skill-75/2024 asks every affiliated school to set up a Composite Skill Lab, and circular
          Skill-13/2026 sets the date: <b>22 Aug 2027</b>. A Skillship lab meets the requirement, and we run it for you.
        </p>
        <a href="#book" className="mt-5 inline-flex h-[52px] items-center justify-center rounded-xl border-2 border-[#0F1419] px-6 font-bold">
          Book a demo
        </a>
      </div>
    </section>
  );
}

function ProofStrip() {
  return (
    <section className="px-5 py-10 sm:py-14" aria-label="Schools that work with Skillship">
      <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <Image
          src="/lp/students-project.webp"
          alt="Students showing a project they built in a Skillship lab"
          width={900}
          height={675}
          sizes="(min-width: 1024px) 560px, 100vw"
          className="h-auto w-full rounded-2xl object-cover"
        />
        <div>
          <p className="text-[15px] font-semibold text-[#4A5560]">Trusted by schools across India</p>
          <ul className="mt-4 grid grid-cols-4 gap-3">
            {LOGOS.map((src) => (
              <li key={src} className="flex h-16 items-center justify-center rounded-xl border border-[#e6dfd0] bg-[#fff] p-2">
                <Image src={src} alt="School logo" width={96} height={48} className="max-h-12 w-auto object-contain grayscale" />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[17px] leading-relaxed">
            <b>100+ schools</b> and <b>50,000+ students</b> learn with Skillship today.
          </p>
        </div>
      </div>
    </section>
  );
}

export default function SchoolLabLandingPage({
  searchParams,
}: {
  searchParams: { v?: string | string[] };
}) {
  const variant: Variant = toVariant(searchParams?.v);
  const hero = HERO[variant];

  return (
    <div className="min-h-screen bg-[#FAF7F0] font-sans text-[#0F1419] antialiased [color-scheme:light]">
      {/* 0 · Top bar: logo and two ways to reach us. No menu. */}
      <header className="sticky top-0 z-30 border-b border-[#e6dfd0] bg-[#fff]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Image src="/brand/skillship-lockup-on-light.svg" alt="Skillship" width={132} height={32} priority className="h-8 w-auto" />
          <div className="flex gap-2">
            <ContactLink method="whatsapp" position="top_bar" className="inline-flex h-10 items-center rounded-full bg-[#2EB6B5] px-4 text-sm font-bold text-[#0F1419]">
              WhatsApp
            </ContactLink>
            <ContactLink method="call" position="top_bar" className="inline-flex h-10 items-center rounded-full bg-[#0F1419] px-4 text-sm font-bold text-[#fff]">
              Call
            </ContactLink>
          </div>
        </div>
      </header>

      <main id="main-content">
        {/* 1 · Hero: the same words as the ad, proof, and the form. */}
        <section className="px-5 pb-10 pt-6 sm:pt-10 lg:pb-16">
          <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
            <div>
              <p className="text-[15px] font-semibold text-[#4A5560]">For principals, trustees and school owners</p>
              <h1 className="mt-2 text-[32px] font-extrabold leading-[1.08] tracking-[-0.015em] sm:text-[44px] lg:text-[48px]">
                {hero.headline}
              </h1>
              <p className="mt-4 max-w-[60ch] text-[17px] leading-relaxed sm:text-lg">{hero.sub}</p>
              <ul className="mt-5 flex flex-wrap gap-2" aria-label="Skillship at a glance">
                {PROOF_CHIPS.map((c) => (
                  <li key={c} className="rounded-full border-2 border-[#0F1419] bg-[#fff] px-3.5 py-1.5 text-[15px] font-semibold">
                    {c}
                  </li>
                ))}
              </ul>
              <Image
                src="/lp/lab-hall.webp"
                alt="A Skillship lab in a school, with stations for drones, robotics and electronics"
                width={622}
                height={388}
                sizes="(min-width: 1024px) 600px, 0px"
                className="mt-8 hidden h-auto w-full rounded-2xl lg:block"
              />
            </div>
            <div id="book" className="scroll-mt-20 lg:sticky lg:top-20 lg:self-start">
              <LeadForm variant={variant} />
            </div>
          </div>
        </section>

        {/* 2 · Proof */}
        <ProofStrip />

        {variant === "skill-lab" && <SkillLabBlock />}

        {/* 3 · What your school gets */}
        <section className="px-5 py-12 sm:py-16" aria-labelledby="gets-title">
          <div className="mx-auto max-w-6xl">
            <SectionTitle>
              <span id="gets-title">Everything your school needs, from one partner</span>
            </SectionTitle>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {GETS.map((g) => (
                <li key={g.title} className="rounded-2xl border border-[#e6dfd0] bg-[#fff] p-5">
                  <h3 className="text-lg font-bold">{g.title}</h3>
                  <p className="mt-1.5 text-[16px] leading-relaxed text-[#4A5560]">{g.body}</p>
                </li>
              ))}
            </ul>
            <div className="mt-6 grid grid-cols-2 gap-4">
              <Image src="/lp/lab-drone.webp" alt="Drone technology station in a Skillship lab" width={646} height={322} sizes="(min-width: 1024px) 560px, 50vw" className="h-auto w-full rounded-2xl" />
              <Image src="/lp/lab-humanoid.webp" alt="Humanoid robot station in a Skillship lab" width={478} height={322} sizes="(min-width: 1024px) 560px, 50vw" className="h-full w-full rounded-2xl object-cover" />
            </div>
          </div>
        </section>

        {/* 4 · The difference: PCB lab, the only dark band on the page. */}
        <section className="bg-[#0F1419] px-5 py-14 text-[#f4f1ea] sm:py-20" aria-labelledby="pcb-title">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="text-[15px] font-bold text-[#F39C32]">Only with Skillship</p>
              <h2 id="pcb-title" className="mt-2 text-[28px] font-extrabold leading-tight text-[#fff] sm:text-[36px]">
                India&apos;s only PCB Manufacturing Lab in schools
              </h2>
              <p className="mt-4 text-[17px] leading-relaxed">
                Students design, make, assemble and test real circuit boards in your school: 19 projects, a PCB machine
                and 10 sensor kits. Part of the Premium lab.
              </p>
              <ol className="mt-5 flex flex-wrap gap-2" aria-label="The six steps students follow">
                {PCB_STEPS.map((s, i) => (
                  <li key={s} className="rounded-full border-2 border-[#F39C32] px-3.5 py-1.5 text-[15px] font-semibold text-[#fff]">
                    {i + 1}. {s}
                  </li>
                ))}
              </ol>
              <p className="mt-6 text-[17px] leading-relaxed">
                Every lab also gets <b className="text-[#fff]">NeoBot</b>, Skillship&apos;s own robotics kit: 100+ projects, from
                block coding to Python.
              </p>
              <p className="mt-6 text-sm text-[#a8b0b8]">We checked other school lab providers in Dec 2026 and found none offering this.</p>
            </div>
            <Image
              src="/lp/pcb-machine.webp"
              alt="The PCB machine students use to make circuit boards"
              width={738}
              height={600}
              sizes="(min-width: 1024px) 520px, 100vw"
              className="mx-auto h-auto w-full max-w-md rounded-2xl bg-[#fff]"
            />
          </div>
        </section>

        {/* 5 · Software */}
        <section className="px-5 py-12 sm:py-16" aria-labelledby="app-title">
          <div className="mx-auto max-w-6xl">
            <SectionTitle>
              <span id="app-title">The lab and the school app, in one plan</span>
            </SectionTitle>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {APP_TILES.map((t) => (
                <li key={t.who} className="rounded-2xl border border-[#e6dfd0] bg-[#fff] p-5">
                  <h3 className="text-lg font-bold">
                    {t.who}
                    {t.upcoming && <span aria-label="coming soon"> ★</span>}
                  </h3>
                  <p className="mt-1.5 text-[16px] leading-relaxed text-[#4A5560]">{t.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-[#4A5560]">★ Coming soon.</p>
          </div>
        </section>

        {variant === "lab" && <SkillLabBlock />}

        {/* 6 · How it works */}
        <section className="px-5 py-12 sm:py-16" aria-labelledby="how-title">
          <div className="mx-auto max-w-3xl">
            <SectionTitle>
              <span id="how-title">From demo to classes</span>
            </SectionTitle>
            <ol className="mt-6 space-y-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[40px_1fr] items-start gap-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F39C32] text-lg font-extrabold text-[#0F1419]" aria-hidden>
                    {i + 1}
                  </span>
                  <p className="pt-1.5 text-[17px] leading-relaxed">
                    <b>{s.title}</b> {s.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 7 · FAQ: native details elements, no script needed. */}
        <section className="px-5 py-12 sm:py-16" aria-labelledby="faq-title">
          <div className="mx-auto max-w-3xl">
            <SectionTitle>
              <span id="faq-title">Questions schools ask</span>
            </SectionTitle>
            <div className="mt-6 divide-y divide-[#e6dfd0] border-y border-[#e6dfd0]">
              {FAQ.map((f) => (
                <details key={f.q} className="group py-1">
                  <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="text-2xl leading-none text-[#4A5560] transition-transform group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="pb-4 text-[17px] leading-relaxed text-[#4A5560]">{f.a}</p>
                </details>
              ))}
              <details className="group py-1">
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                  I&apos;m a parent. Where do I go?
                  <span className="text-2xl leading-none text-[#4A5560] transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="pb-4 text-[17px] leading-relaxed text-[#4A5560]">
                  This page is for schools. For classes and workshops for your child, see{" "}
                  <a href="/workshops" className="font-semibold text-[#0F1419] underline underline-offset-2">our workshops</a>.
                </p>
              </details>
            </div>
          </div>
        </section>

        {/* 8 · Final call to action */}
        <section className="px-5 pb-16 pt-4 sm:pb-24" aria-labelledby="final-title">
          <div className="mx-auto max-w-3xl rounded-2xl bg-[#fff] p-6 text-center shadow-[0_2px_16px_rgba(15,20,25,0.08)] sm:p-10">
            <h2 id="final-title" className="text-[26px] font-extrabold leading-tight sm:text-[32px]">
              Book a demo for your school
            </h2>
            <p className="mt-2 text-[17px] text-[#4A5560]">We&apos;ll call you {CONTACT.callbackPromise} to fix a time.</p>
            <a href="#book" className="mt-6 flex h-[52px] w-full items-center justify-center rounded-xl bg-[#F39C32] text-[17px] font-extrabold text-[#0F1419] sm:mx-auto sm:max-w-sm">
              Book a demo
            </a>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:mx-auto sm:max-w-sm">
              <ContactLink method="call" position="final_cta" className="flex h-[52px] items-center justify-center rounded-xl border-2 border-[#0F1419] font-bold">
                Call
              </ContactLink>
              <ContactLink method="whatsapp" position="final_cta" className="flex h-[52px] items-center justify-center rounded-xl border-2 border-[#0F1419] font-bold">
                WhatsApp
              </ContactLink>
            </div>
          </div>
        </section>
      </main>

      {/* 9 · Footer: who we are, for owners who check, and for Google. */}
      <footer className="bg-[#0F1419] px-5 pb-28 pt-8 text-sm leading-relaxed text-[#c7ced6] lg:pb-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
          <span>© {new Date().getFullYear()} {CONTACT.legalName}</span>
          <span>{CONTACT.address}</span>
          <a href={CONTACT.phoneHref} className="underline-offset-2 hover:underline">{CONTACT.phoneDisplay}</a>
          <a href={`mailto:${CONTACT.email}`} className="underline-offset-2 hover:underline">{CONTACT.email}</a>
          <a href="/privacy" className="underline-offset-2 hover:underline">Privacy</a>
          <a href="/terms" className="underline-offset-2 hover:underline">Terms</a>
        </div>
      </footer>

      <StickyCta />
    </div>
  );
}
