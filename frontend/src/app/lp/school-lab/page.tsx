/*
 * File:    frontend/src/app/lp/school-lab/page.tsx
 * Purpose: Google Ads landing page for school decision makers.
 *          /lp/school-lab?v=skill-lab  → "CBSE Composite Skill Lab" ad group
 *          /lp/school-lab?v=lab        → "Robotics, AI and STEM lab" ad group (default)
 * Owner:   Navanish
 *
 * One page, one reader, one action: a principal or school owner asks for a
 * demo. Outside the (public) route group on purpose, so there is no site menu,
 * footer or chat widget: every extra link is a way out. Hidden from search
 * engines; it exists only for paid traffic.
 *
 * Order (why): the headline repeats the search → the form is on the first
 * screen → school logos (others trust us) → what the lab does for the
 * school → the 11 labs, shown with real photos → the PCB lab, our one-of-a-kind
 * → video → us vs a typical lab vendor → how it works → FAQ → last call.
 */

import type { Metadata } from "next";
import { existsSync } from "node:fs";
import path from "node:path";
import Image from "next/image";
import { Inter_Tight, Instrument_Serif } from "next/font/google";
import {
  Bot,
  Box,
  Brain,
  ChartColumn,
  Check,
  CircleCheck,
  CircuitBoard,
  Code,
  Compass,
  Cpu,
  Fan,
  Glasses,
  Hand,
  PersonStanding,
  Plane,
  School,
  Telescope,
  Trophy,
  Users,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { LeadForm } from "@/components/lp/LeadForm";
import { StickyCta } from "@/components/lp/StickyCta";
import { ContactLink } from "@/components/lp/ContactLink";
import { VideoPlayer } from "@/components/lp/VideoPlayer";
import {
  COMPARE,
  CONTACT,
  FAQ,
  HERO,
  LABS,
  LOGOS,
  PCB_FACTS,
  SCHOOL_GAINS,
  STATS,
  STEPS,
  TESTIMONIALS,
  VIDEOS,
  toVariant,
  type Variant,
} from "@/components/lp/content";

const display = Inter_Tight({ subsets: ["latin"], weight: ["700", "800"], variable: "--lp-display", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--lp-serif", display: "swap" });

export const metadata: Metadata = {
  title: "Book a demo: AI, robotics and Composite Skill Labs for schools",
  description:
    "Skillship sets up 11 labs in your school, places a trained trainer on your campus and runs the classes. Book a demo for your school.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/lp/school-lab" },
};

const ICONS: Record<string, LucideIcon> = {
  brain: Brain,
  bot: Bot,
  code: Code,
  cpu: Cpu,
  drone: Fan,
  plane: Plane,
  rocket: Telescope,
  box: Box,
  glasses: Glasses,
  humanoid: PersonStanding,
  circuit: CircuitBoard,
  school: School,
  check: CircleCheck,
  users: Users,
  chart: ChartColumn,
  wrench: Wrench,
  compass: Compass,
  hand: Hand,
  trophy: Trophy,
  zap: Zap,
};

// The video is a large media file kept out of git; show its section only
// when the file has been placed in /public on the server.
const HAS_VIDEO = Boolean(VIDEOS.lab.src) && existsSync(path.join(process.cwd(), "public", VIDEOS.lab.src));

const H = "[font-family:var(--lp-display)]";
const ACCENT = "[font-family:var(--lp-serif)] font-normal italic text-[#F39C32]";

function Kicker({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`text-[13px] font-bold uppercase tracking-[0.12em] ${dark ? "text-[#F39C32]" : "text-[#c2741a]"}`}>{children}</p>
  );
}

function Title({ children, id, dark }: { children: React.ReactNode; id: string; dark?: boolean }) {
  return (
    <h2 id={id} className={`${H} mt-2 text-[30px] font-extrabold leading-[1.08] tracking-[-0.02em] sm:text-[40px] ${dark ? "text-[#fff]" : ""}`}>
      {children}
    </h2>
  );
}

function SkillLabBand({ variant }: { variant: Variant }) {
  return (
    <section className="px-5 py-14 sm:py-20" aria-labelledby="csl-title">
      <div className="mx-auto grid max-w-6xl gap-8 rounded-3xl bg-[#fff] p-6 shadow-[0_1px_0_#e6dfd0] sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <Kicker>CBSE Composite Skill Lab</Kicker>
          <Title id="csl-title">
            {variant === "skill-lab" ? (
              <>The deadline is fixed. <span className={ACCENT}>Your lab can be too.</span></>
            ) : (
              <>Also your <span className={ACCENT}>CBSE Composite Skill Lab.</span></>
            )}
          </Title>
          <p className="mt-4 max-w-[62ch] text-[17px] leading-relaxed text-[#4A5560]">
            CBSE circular Skill-75/2024 asks every affiliated school to set up a Composite Skill Lab, and circular Skill-13/2026
            sets the date. A Skillship lab meets the requirement, and we run it for you.
          </p>
        </div>
        <div className="rounded-2xl bg-[#0F1419] px-6 py-5 text-center text-[#fff]">
          <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#a8b0b8]">Deadline</p>
          <p className={`${H} mt-1 text-[40px] font-extrabold leading-none`}>22 Aug 2027</p>
          <a href="#book" className="mt-4 inline-flex h-[48px] items-center justify-center rounded-xl bg-[#F39C32] px-5 font-extrabold text-[#0F1419]">
            Book a demo
          </a>
        </div>
      </div>
    </section>
  );
}

export default function SchoolLabLandingPage({ searchParams }: { searchParams: { v?: string | string[] } }) {
  const variant: Variant = toVariant(searchParams?.v);
  const hero = HERO[variant];

  return (
    <div className={`${display.variable} ${serif.variable} min-h-screen bg-[#FAF7F0] font-sans text-[#0F1419] antialiased [color-scheme:light]`}>
      {/* Top bar: the logo and two ways to reach us. No menu. */}
      <header className="sticky top-0 z-30 border-b border-[#ffffff14] bg-[#0F1419]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Image src="/brand/skillship-lockup-on-dark.svg" alt="Skillship" width={132} height={32} priority className="h-8 w-auto" />
          <div className="flex gap-2">
            <ContactLink method="whatsapp" position="top_bar" className="inline-flex h-10 items-center rounded-full border border-[#ffffff33] px-4 text-sm font-bold text-[#fff]">
              WhatsApp
            </ContactLink>
            <ContactLink method="call" position="top_bar" className="inline-flex h-10 items-center rounded-full bg-[#F39C32] px-4 text-sm font-extrabold text-[#0F1419]">
              Call
            </ContactLink>
          </div>
        </div>
      </header>

      <main id="main-content">
        {/* 1 · Hero: the words they searched, the promise, proof, the form. */}
        <section className="relative overflow-hidden bg-[#0F1419] px-5 pb-12 pt-8 text-[#f4f1ea] sm:pt-12 lg:pb-20">
          <Image
            src="/lp/lab-hall.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="hidden object-cover opacity-25 lg:block"
          />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-[#0F1419] via-[#0F1419]/90 to-[#0F1419]/40 lg:block" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-14">
            <div className="lg:pt-6">
              <Kicker dark>{hero.eyebrow}</Kicker>
              <h1 className={`${H} mt-3 text-[36px] font-extrabold leading-[1.04] tracking-[-0.025em] text-[#fff] sm:text-[52px] lg:text-[58px]`}>
                {hero.lead} <span className={ACCENT}>{hero.accent}</span>
                {hero.tail}
              </h1>
              <p className="mt-4 max-w-[56ch] text-[17px] leading-relaxed text-[#d5d9de] sm:text-[19px]">{hero.sub}</p>
              <dl className="mt-6 grid max-w-md grid-cols-[1fr_1.3fr_1fr] gap-3 border-t border-[#ffffff26] pt-5">
                {STATS.map((s) => (
                  <div key={s.label}>
                    <dt className="sr-only">{s.label}</dt>
                    <dd>
                      <span className={`${H} block text-[23px] font-extrabold leading-none text-[#fff] sm:text-[34px]`}>{s.value}</span>
                      <span className="mt-1 block text-[13px] leading-snug text-[#a8b0b8]">{s.label}</span>
                    </dd>
                  </div>
                ))}
              </dl>
              <ul className="mt-6 hidden space-y-2 text-[16px] text-[#d5d9de] lg:block">
                {["A trained trainer on your campus", "Lab, curriculum and upkeep in one plan", "India's only PCB Manufacturing Lab for schools"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check className="h-5 w-5 shrink-0 text-[#2EB6B5]" aria-hidden strokeWidth={3} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div id="book" className="scroll-mt-20">
              <LeadForm variant={variant} idPrefix="hero" />
            </div>
          </div>
        </section>

        {/* 2 · Logos: schools already with Skillship. */}
        <section className="border-b border-[#e6dfd0] bg-[#fff] px-5 py-8" aria-label="Schools that work with Skillship">
          <div className="mx-auto max-w-6xl">
            <p className="text-center text-[14px] font-semibold text-[#4A5560]">Trusted by 100+ schools across India</p>
            <ul className="mt-5 grid grid-cols-4 items-center gap-x-4 gap-y-5 sm:grid-cols-6 lg:grid-cols-12">
              {LOGOS.map((src) => (
                <li key={src} className="flex h-12 items-center justify-center">
                  <Image src={src} alt="Partner school logo" width={96} height={48} className="max-h-12 w-auto object-contain opacity-80 grayscale" />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 2b · Video: second screen, right after the logos. Tap to play, never autoplay. */}
        {HAS_VIDEO && (
          <section className="px-5 py-14 sm:py-20" aria-labelledby="video-title">
            <div className="mx-auto grid max-w-5xl items-center gap-8 md:grid-cols-[1fr_340px] md:gap-14">
              <div>
                <Kicker>See it for yourself</Kicker>
                <Title id="video-title">
                  {variant === "skill-lab" ? (
                    <>The Composite Skill Lab, <span className={ACCENT}>explained in 80 seconds.</span></>
                  ) : (
                    <>11 labs, <span className={ACCENT}>explained in 80 seconds.</span></>
                  )}
                </Title>
                <p className="mt-4 max-w-[48ch] text-[17px] leading-relaxed text-[#4A5560]">
                  The CBSE deadline, the 11 labs your students get, and what we do for your school: the lab setup, a dedicated
                  instructor and the software.
                </p>
                <a href="#book" className="mt-6 hidden h-[52px] items-center justify-center rounded-xl bg-[#F39C32] px-6 text-[17px] font-extrabold text-[#0F1419] md:inline-flex">
                  Book a demo
                </a>
              </div>
              <div className="mx-auto w-full max-w-[300px] md:max-w-none">
                <VideoPlayer src={VIDEOS.lab.src} poster={VIDEOS.lab.poster} title={VIDEOS.lab.title} vertical />
              </div>
            </div>
          </section>
        )}

        {variant === "skill-lab" && <SkillLabBand variant={variant} />}

        {/* 3 · What it does for the school (the principal's view). */}
        <section className="px-5 py-14 sm:py-20" aria-labelledby="gains-title">
          <div className="mx-auto max-w-6xl">
            <Kicker>For your school, not just your students</Kicker>
            <Title id="gains-title">
              More than a lab. <span className={ACCENT}>A reason parents choose you.</span>
            </Title>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SCHOOL_GAINS.map((g) => {
                const Icon = ICONS[g.icon];
                return (
                  <li key={g.title} className="rounded-2xl border border-[#e6dfd0] bg-[#fff] p-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FAF4E6]">
                      <Icon className="h-6 w-6 text-[#c2741a]" aria-hidden />
                    </span>
                    <h3 className={`${H} mt-4 text-[20px] font-bold leading-snug`}>{g.title}</h3>
                    <p className="mt-2 text-[16px] leading-relaxed text-[#4A5560]">{g.body}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* 4 · The 11 labs, with real photos. */}
        <section className="bg-[#fff] px-5 py-14 sm:py-20" aria-labelledby="labs-title">
          <div className="mx-auto max-w-6xl">
            <Kicker>The Skillship lab</Kicker>
            <Title id="labs-title">
              11 labs. <span className={ACCENT}>One room in your school.</span>
            </Title>
            <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-[#4A5560]">
              Real Skillship labs in schools today. Students build robots, fly drones, look through a telescope and make their own circuit boards.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:grid-rows-2">
              <figure className="relative col-span-2 row-span-2 overflow-hidden rounded-2xl">
                <Image src="/lp/lab-hall.webp" alt="A Skillship lab hall with stations for electronics, drones and robotics" width={622} height={388} sizes="(min-width: 640px) 50vw, 100vw" className="h-full w-full object-cover" />
                <figcaption className="absolute bottom-3 left-3 rounded-full bg-[#0F1419]/80 px-3 py-1 text-[13px] font-semibold text-[#fff]">A Skillship lab, in a school</figcaption>
              </figure>
              <Image src="/lp/lab-humanoid.webp" alt="Humanoid robot station" width={478} height={322} sizes="(min-width: 640px) 25vw, 50vw" className="h-full w-full rounded-2xl object-cover" />
              <Image src="/lp/lab-drone.webp" alt="Drone technology station" width={646} height={322} sizes="(min-width: 640px) 25vw, 50vw" className="h-full w-full rounded-2xl object-cover" />
              <Image src="/lp/lab-space.webp" alt="Space technology station with a telescope" width={586} height={243} sizes="(min-width: 640px) 25vw, 50vw" className="h-full w-full rounded-2xl object-cover" />
              <Image src="/lp/students-project.webp" alt="Students with a project they built" width={900} height={675} sizes="(min-width: 640px) 25vw, 50vw" className="h-full w-full rounded-2xl object-cover" />
            </div>

            <ol className="mt-10 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {LABS.map((lab, i) => {
                const Icon = ICONS[lab.icon];
                return (
                  <li
                    key={lab.name}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${lab.only ? "border-[#0F1419] bg-[#0F1419] text-[#fff]" : "border-[#e6dfd0] bg-[#FAF7F0]"}`}
                  >
                    <span className={`w-6 text-right text-[13px] font-bold ${lab.only ? "text-[#F39C32]" : "text-[#8a929b]"}`}>{String(i + 1).padStart(2, "0")}</span>
                    <Icon className={`h-5 w-5 shrink-0 ${lab.only ? "text-[#F39C32]" : "text-[#c2741a]"}`} aria-hidden />
                    <span className="text-[16px] font-semibold leading-snug">
                      {lab.name}
                      {lab.only && <span className="block text-[13px] font-semibold text-[#F39C32]">Only with Skillship in India</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 text-[15px] text-[#4A5560]">Plus NeoBot robotics kits, IoT sensors and Code4AI coding for every class. All 11 labs come with the Premium lab; the demo shows what fits your school.</p>
          </div>
        </section>

        {/* 5 · The one-of-a-kind: PCB lab. The only full dark band after the hero. */}
        <section className="bg-[#0F1419] px-5 py-16 text-[#d5d9de] sm:py-24" aria-labelledby="pcb-title">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <Kicker dark>Only with Skillship</Kicker>
              <Title id="pcb-title" dark>
                India&apos;s only PCB Manufacturing Lab <span className={ACCENT}>in schools.</span>
              </Title>
              <p className="mt-4 text-[17px] leading-relaxed">
                Your students design a circuit board, cut it on a PCB machine, solder the parts and make it work. The same steps
                engineers follow, in your school.
              </p>
              <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-[#ffffff26] pt-6">
                {PCB_FACTS.map((f) => (
                  <div key={f.label}>
                    <dt className="sr-only">{f.label}</dt>
                    <dd>
                      <span className={`${H} block text-[40px] font-extrabold leading-none text-[#fff]`}>{f.value}</span>
                      <span className="mt-1 block text-[14px] text-[#a8b0b8]">{f.label}</span>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-[16px] leading-relaxed">
                Plus <b className="text-[#fff]">NeoBot</b>, Skillship&apos;s own robotics kit: 100+ projects, from block coding to Python.
              </p>
              <p className="mt-6 text-[13px] text-[#8a929b]">We checked other school lab providers in Dec 2026 and found none offering this.</p>
            </div>
            <div className="rounded-3xl bg-[#fff] p-6">
              <Image src="/lp/pcb-machine.webp" alt="The PCB machine students use to make circuit boards" width={738} height={600} sizes="(min-width: 1024px) 480px, 100vw" className="h-auto w-full" />
            </div>
          </div>
        </section>

        {variant === "lab" && <SkillLabBand variant={variant} />}

        {/* 7 · Us vs a typical lab vendor. */}
        <section className="px-5 py-14 sm:py-20" aria-labelledby="compare-title">
          <div className="mx-auto max-w-4xl">
            <Kicker>Why schools choose Skillship</Kicker>
            <Title id="compare-title">
              Most lab companies sell you equipment. <span className={ACCENT}>We run the lab.</span>
            </Title>
            <div className="mt-8 overflow-hidden rounded-2xl border border-[#e6dfd0] bg-[#fff]">
              <div className="grid grid-cols-[1fr_1fr] border-b border-[#e6dfd0] bg-[#FAF4E6] text-[14px] font-bold sm:grid-cols-[1.1fr_1fr_1fr]">
                <span className="hidden px-4 py-3 sm:block" />
                <span className="px-4 py-3 text-[#4A5560]">Typical lab vendor</span>
                <span className="bg-[#0F1419] px-4 py-3 text-[#fff]">Skillship</span>
              </div>
              {COMPARE.map((c) => (
                <div key={c.row} className="grid grid-cols-[1fr_1fr] border-b border-[#e6dfd0] last:border-0 sm:grid-cols-[1.1fr_1fr_1fr]">
                  <span className="col-span-2 px-4 pt-4 text-[15px] font-bold sm:col-span-1 sm:py-4">{c.row}</span>
                  <span className="flex gap-2 px-4 py-3 text-[15px] text-[#4A5560] sm:py-4">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-[#b42318]" aria-hidden strokeWidth={3} />
                    {c.them}
                  </span>
                  <span className="flex gap-2 bg-[#f3fbfb] px-4 py-3 text-[15px] font-semibold sm:py-4">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1f8f8e]" aria-hidden strokeWidth={3} />
                    {c.us}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8 · Testimonials (shown once Skillship gives real, approved quotes). */}
        {TESTIMONIALS.length > 0 && (
          <section className="bg-[#fff] px-5 py-14 sm:py-20" aria-labelledby="quotes-title">
            <div className="mx-auto max-w-6xl">
              <Kicker>From principals</Kicker>
              <Title id="quotes-title">What schools say</Title>
              <ul className="mt-8 grid gap-4 md:grid-cols-2">
                {TESTIMONIALS.map((t) => (
                  <li key={t.name} className="rounded-2xl border border-[#e6dfd0] p-6">
                    <blockquote className="text-[18px] leading-relaxed">&ldquo;{t.quote}&rdquo;</blockquote>
                    <p className="mt-4 text-[15px] font-bold">{t.name}</p>
                    <p className="text-[14px] text-[#4A5560]">{t.role}, {t.school}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* 9 · How it works */}
        <section className="bg-[#fff] px-5 py-14 sm:py-20" aria-labelledby="how-title">
          <div className="mx-auto max-w-6xl">
            <Kicker>How it works</Kicker>
            <Title id="how-title">
              From demo to classes, <span className={ACCENT}>we do the work.</span>
            </Title>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-2xl bg-[#FAF7F0] p-6">
                  <span className={`${H} text-[40px] font-extrabold leading-none text-[#F39C32]`}>{i + 1}</span>
                  <h3 className={`${H} mt-3 text-[20px] font-bold`}>{s.title}</h3>
                  <p className="mt-1 text-[16px] leading-relaxed text-[#4A5560]">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 10 · FAQ: native details elements, no script. */}
        <section className="px-5 py-14 sm:py-20" aria-labelledby="faq-title">
          <div className="mx-auto max-w-3xl">
            <Kicker>Questions</Kicker>
            <Title id="faq-title">What principals ask us</Title>
            <div className="mt-6 divide-y divide-[#e6dfd0] border-y border-[#e6dfd0]">
              {FAQ.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="text-2xl leading-none text-[#c2741a] transition-transform group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="pb-5 text-[17px] leading-relaxed text-[#4A5560]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 11 · Last call: the form again, for people who read everything. */}
        <section className="bg-[#0F1419] px-5 py-16 sm:py-24" aria-labelledby="final-title">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
            <div className="text-[#d5d9de]">
              <Kicker dark>Next step</Kicker>
              <Title id="final-title" dark>
                See the lab <span className={ACCENT}>before you decide.</span>
              </Title>
              <p className="mt-4 max-w-[50ch] text-[17px] leading-relaxed">
                Book a demo. We call you {CONTACT.callbackPromise}, understand your school and fix a time that suits you.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ContactLink method="call" position="final" className="inline-flex h-[52px] items-center rounded-xl border-2 border-[#ffffff55] px-5 font-bold text-[#fff]">
                  Call {CONTACT.phoneDisplay}
                </ContactLink>
                <ContactLink method="whatsapp" position="final" className="inline-flex h-[52px] items-center rounded-xl border-2 border-[#ffffff55] px-5 font-bold text-[#fff]">
                  WhatsApp
                </ContactLink>
              </div>
            </div>
            <LeadForm variant={variant} idPrefix="final" />
          </div>
        </section>
      </main>

      {/* Footer: who we are, for owners who check and for Google's review. */}
      <footer className="border-t border-[#ffffff14] bg-[#0F1419] px-5 pb-28 pt-8 text-sm leading-relaxed text-[#a8b0b8] lg:pb-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
          <span>© {new Date().getFullYear()} {CONTACT.legalName}</span>
          <span>{CONTACT.address}</span>
          <a href={CONTACT.phoneHref} className="hover:text-[#fff]">{CONTACT.phoneDisplay}</a>
          <a href={`mailto:${CONTACT.email}`} className="hover:text-[#fff]">{CONTACT.email}</a>
          <a href="/privacy" className="hover:text-[#fff]">Privacy</a>
          <a href="/terms" className="hover:text-[#fff]">Terms</a>
        </div>
      </footer>

      <StickyCta />
    </div>
  );
}
