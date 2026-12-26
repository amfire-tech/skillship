/*
 * File:    frontend/src/app/lp/school-lab/page.tsx
 * Purpose: Google Ads landing page for school decision makers.
 *          /lp/school-lab?v=skill-lab  → "CSL buyers" ad group
 *          /lp/school-lab?v=lab        → "Robotics lab" ad group (default)
 *          /lp/school-lab?v=cost       → "Lab cost" ad group
 * Owner:   Navanish
 *
 * One page, one reader, one action: a principal or school owner taps "Chat on
 * WhatsApp" (name, mobile and school, then WhatsApp opens with the message
 * typed in), or asks for a call back (role, name, mobile). Outside the (public) route group on purpose: no
 * site menu, no footer links out, no chat widget. Hidden from search engines.
 *
 * The story, top to bottom (changed 21 Dec 2026 after 24 clicks, 0 leads):
 *   1 Hero: the words they searched + the offer for their city (from the ad's
 *     location ID), big + the 49 s founder video, playing at once, with
 *     sound when the browser allows it + the two actions
 *   2 Logos: others already trust us
 *   3 Lab tour (32 s; starts when on screen, and the first video stops).
 *     ?v=cost shows "what the cost depends on" before it; the other versions
 *     show that near the end. No second video in Bengaluru and Hyderabad.
 *   4 The big idea: an AI School = lab + teachers + software (IaaS, TaaS,
 *     SaaS), we give all three
 *   5 the 11 labs, 6 the PCB lab (proof, in pictures)
 *   7 The Skillship app (software others don't have)
 *   8 How it works, 9 comparison (10 rows), 10 two promises, 11 cost
 *  12 Why now: three dated facts (the deadline is real)
 *  13 FAQ, 14 the question again with the form
 * Research behind the order: growth/03-ads/google-launch/research/08.
 * Every section ends with a way to book.
 */

import type { Metadata } from "next";
import Image from "next/image";
import { Instrument_Serif } from "next/font/google";
import {
  Box,
  ChartColumn,
  Check,
  CircuitBoard,
  Code,
  Fan,
  Glasses,
  Hand,
  Heart,
  Minus,
  PersonStanding,
  Plane,
  School,
  ShieldCheck,
  Telescope,
  Trophy,
  Users,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { StickyCta } from "@/components/lp/StickyCta";
import { WhatsAppButton, WhatsAppIcon } from "@/components/lp/WhatsAppButton";
import { WhatsAppForm } from "@/components/lp/WhatsAppForm";
import { HeroActions, HeroVideo, HideInSouth, LabTourVideo, OfferBanner, PriceTag } from "@/components/lp/Hero";
import { ScrollProgress } from "@/components/lp/ScrollProgress";
import {
  APP,
  CBSE_LINE,
  COMPARE,
  CONTACT,
  COST_FACTORS,
  FAQ,
  HERO,
  HERO_POINTS,
  LABS,
  LOGOS,
  PCB_FACTS,
  PILLARS,
  PROMISES,
  STEPS,
  TESTIMONIALS,
  WHY_NOW,
  toVariant,
  type Mark,
  type Variant,
} from "@/components/lp/content";

// Headings use the site's Inter (already loaded by the root layout) with
// tighter letter-spacing, instead of a second heading font: one font file
// fewer on the first screen. See --lp-display on the wrapper below.
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--lp-serif", display: "swap" });

export const metadata: Metadata = {
  title: "AI, robotics and Composite Skill Labs for schools",
  description:
    "Skillship builds and runs an AI, robotics and STEM lab in your school: 11 labs, a trained teacher on campus and AI software. Get a demo at your school.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/lp/school-lab" },
};

const ICONS: Record<string, LucideIcon> = {
  drone: Fan,
  plane: Plane,
  rocket: Telescope,
  box: Box,
  glasses: Glasses,
  humanoid: PersonStanding,
  circuit: CircuitBoard,
  school: School,
  users: Users,
  code: Code,
  chart: ChartColumn,
  heart: Heart,
  wrench: Wrench,
  hand: Hand,
  trophy: Trophy,
  zap: Zap,
};

const H = "[font-family:var(--lp-display)]";
const ACCENT = "[font-family:var(--lp-serif)] font-normal italic text-[#F39C32]";

function Kicker({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`text-[13px] font-bold uppercase tracking-[0.12em] ${dark ? "text-[#F39C32]" : "text-[#a35c10]"}`}>{children}</p>
  );
}

function Title({ children, id, dark }: { children: React.ReactNode; id: string; dark?: boolean }) {
  return (
    <h2 id={id} className={`${H} mt-2 text-[30px] font-extrabold leading-[1.08] tracking-[-0.02em] sm:text-[40px] ${dark ? "text-[#fff]" : ""}`}>
      {children}
    </h2>
  );
}

/** A short line and button at the end of a section: WhatsApp is always one tap away. */
function NextStep({ text, dark, variant }: { text: string; dark?: boolean; variant: Variant }) {
  return (
    <div className={`mt-10 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5 ${dark ? "text-[#d5d9de]" : "text-[#4A5560]"}`}>
      <WhatsAppButton
        button="section"
        variant={variant}
        className="inline-flex h-[52px] items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 text-[17px] font-extrabold text-[#0F1419]"
      >
        <WhatsAppIcon />
        Chat on WhatsApp
      </WhatsAppButton>
      <span className="text-[15px]">{text}</span>
    </div>
  );
}

/** The starting price, what the exact price depends on, and one tap to ask for it. */
function CostSection({ variant }: { variant: Variant }) {
  return (
    <section id="cost" className="scroll-mt-16 px-5 py-14 sm:py-20" aria-labelledby="cost-title">
      <div className="mx-auto max-w-6xl">
        <Kicker>Cost</Kicker>
        <Title id="cost-title">
          Your exact cost depends <span className={ACCENT}>on three things.</span>
        </Title>
        <PriceTag dark={false} className="mt-5" />
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {COST_FACTORS.map((c) => (
            <li key={c.title} className="rounded-2xl border border-[#e6dfd0] bg-[#fff] p-6">
              <h3 className={`${H} text-[22px] font-extrabold leading-tight`}>{c.title}</h3>
              <p className="mt-2 text-[17px] leading-relaxed text-[#4A5560]">{c.body}</p>
            </li>
          ))}
        </ul>
        <NextStep text="Send us your number of students. We reply within 1 hour (7 am to 10 pm)." variant={variant} />
      </div>
    </section>
  );
}

function MarkCell({ m, us }: { m: Mark; us?: boolean }) {
  if (m === "yes")
    return (
      <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${us ? "bg-[#1f8f8e]" : "bg-[#e3f3f3]"}`}>
        <Check className={`h-4 w-4 ${us ? "text-[#fff]" : "text-[#1f8f8e]"}`} strokeWidth={3} aria-label="Yes" />
      </span>
    );
  if (m === "part")
    return (
      <span className="inline-flex h-7 items-center justify-center rounded-full bg-[#f3eee2] px-2 text-[12px] font-bold text-[#6b5a35]">
        <Minus className="mr-0.5 h-3 w-3" strokeWidth={3} aria-hidden />
        Some
      </span>
    );
  return (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#fbeceb]">
      <X className="h-4 w-4 text-[#b42318]" strokeWidth={3} aria-label="No" />
    </span>
  );
}

// Speed: both versions are built once as static HTML and served ready-made.
// The ads' URLs stay /lp/school-lab?v=skill-lab and /lp/school-lab; a
// rewrite in next.config.js maps them here, keeping the query (gclid, UTMs)
// in the browser for the tracking code.
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ variant: "lab" }, { variant: "skill-lab" }, { variant: "cost" }];
}

export default function SchoolLabLandingPage({ params }: { params: { variant: string } }) {
  const variant: Variant = toVariant(params.variant);
  const hero = HERO[variant];

  return (
    <div
      style={{ ["--lp-display" as string]: "var(--font-inter), Inter, system-ui, sans-serif" }}
      className={`${serif.variable} min-h-screen bg-[#FAF7F0] font-sans text-[#0F1419] antialiased [color-scheme:light] [&_[class*='lp-display']]:tracking-[-0.02em]`}
    >
      {/* Top bar: the logo and "WhatsApp us". */}
      <header className="sticky top-0 z-30 bg-[#0F1419]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Image src="/brand/skillship-lockup-on-dark.svg" alt="Skillship" width={132} height={32} priority className="h-8 w-auto" />
          <div className="flex items-center gap-3">
            <a href="#hero-actions" className="hidden text-sm font-bold text-[#f4f1ea] underline underline-offset-4 sm:inline">
              Prefer a call back?
            </a>
            <WhatsAppButton
              button="top_bar"
              variant={variant}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#25D366] px-4 text-sm font-extrabold text-[#0F1419] shadow-[0_0_0_3px_rgba(37,211,102,0.25)] transition-colors hover:bg-[#1ebe5a]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              WhatsApp us
            </WhatsAppButton>
          </div>
        </div>
        <ScrollProgress />
      </header>

      <main id="main-content">
        {/* 1 · Hero: the words they searched, the offer for their city, the
            founder video (the full 9:16 frame) with the starting price, then
            WhatsApp (or a call back). On a phone the order is headline → offer
            → video beside the price → actions; on a computer the video sits on
            the right. */}
        <section className="relative overflow-hidden bg-[#0F1419] px-5 pb-12 pt-4 text-[#f4f1ea] sm:pt-12 lg:pb-20">
          <Image src="/lp/lab-hall.webp" alt="" fill sizes="100vw" className="hidden object-cover opacity-25 lg:block" />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-[#0F1419] via-[#0F1419]/90 to-[#0F1419]/40 lg:block" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl gap-3 sm:gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-x-14 lg:gap-y-6">
            <div className="lg:col-start-1 lg:row-start-1 lg:pt-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#F39C32] sm:text-[13px] sm:tracking-[0.12em]">{hero.eyebrow}</p>
              <h1 className={`${H} mt-1.5 text-[26px] font-extrabold leading-[1.08] sm:mt-3 sm:leading-[1.05] tracking-[-0.025em] text-[#fff] sm:text-[50px] lg:text-[56px]`}>
                {hero.lead} <span className={`${ACCENT} hidden sm:inline`}>{hero.accent}</span>
              </h1>
              <OfferBanner variant={variant} position="offer" className="mt-3 sm:mt-6" />
              <PriceTag className="mt-5 hidden lg:inline-flex" />
              <p className="mt-4 hidden max-w-[52ch] text-[17px] leading-relaxed text-[#d5d9de] sm:block sm:text-[19px]">{hero.sub}</p>
            </div>
            {/* As tall as the screen allows, so the headline, the offer, the
                price and the whole video show together, with nothing cut off. */}
            <div className="flex items-stretch gap-3 sm:gap-5 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:justify-center">
              <div className="w-[clamp(180px,min(calc((100svh_-_256px)*0.5625),calc(100vw_-_160px)),320px)] shrink-0 lg:w-[clamp(250px,calc((100svh_-_132px)*0.5625),400px)]">
                <HeroVideo />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-3 sm:max-w-[260px] lg:hidden">
                <PriceTag stacked />
                <ul className="space-y-2.5 text-[14px] font-semibold leading-snug text-[#f4f1ea] sm:text-[17px]">
                  {["11 labs in one room", "Trained teacher on campus", "AI software"].map((t) => (
                    <li key={t} className="flex gap-1.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2EB6B5]" aria-hidden strokeWidth={3} />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="w-full max-w-md lg:col-start-1 lg:row-start-2">
              <HeroActions variant={variant} position="hero" />
              <p className="mt-5 flex items-start gap-2 text-[15px] leading-snug text-[#d5d9de]">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2EB6B5]" aria-hidden />
                {CBSE_LINE}
              </p>
              <p className="mt-3 inline-flex rounded-full border border-[#ffffff26] px-3 py-1.5 text-[14px] font-semibold text-[#f4f1ea]">
                100+ schools · 50,000+ students · 11 labs
              </p>
              <ul className="mt-6 hidden space-y-2 text-[16px] text-[#d5d9de] lg:block">
                {HERO_POINTS.map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check className="h-5 w-5 shrink-0 text-[#2EB6B5]" aria-hidden strokeWidth={3} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 2 · Logos and numbers: schools already with Skillship. */}
        <section className="border-b border-[#e6dfd0] bg-[#fff] px-5 py-8" aria-label="Schools that work with Skillship">
          <div className="mx-auto max-w-6xl">
            <p className="text-center text-[15px] font-semibold text-[#4A5560]">
              <b className="text-[#0F1419]">100+ schools</b> and <b className="text-[#0F1419]">50,000+ students</b> learn with Skillship
            </p>
            <ul className="mt-5 grid grid-cols-4 items-center gap-x-4 gap-y-5 sm:grid-cols-6 lg:grid-cols-12">
              {LOGOS.map((src) => (
                <li key={src} className="flex h-12 items-center justify-center">
                  <Image src={src} alt="Partner school logo" width={96} height={48} className="max-h-12 w-auto object-contain opacity-80 grayscale" />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 3 · Cost: what the price depends on. First thing after the logos for
            people who searched the cost; lower down for everyone else. */}
        {variant === "cost" && <CostSection variant={variant} />}

        {/* 3b · Lab tour: 32 seconds inside a real lab, plays when on screen. In
            Bengaluru and Hyderabad it is already the first video. */}
        <HideInSouth>
          <section id="video" className="scroll-mt-16 bg-[#0F1419] px-5 py-12 text-[#d5d9de] sm:py-20" aria-labelledby="video-title">
            <div className="mx-auto grid max-w-5xl items-center gap-6 md:grid-cols-[1fr_330px] md:gap-14">
              <div>
                <Kicker dark>See the lab</Kicker>
                <Title id="video-title" dark>
                  Inside a real lab, <span className={ACCENT}>in 32 seconds.</span>
                </Title>
                <WhatsAppButton
                  button="video"
                  variant={variant}
                  className="mt-6 hidden h-[52px] items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 text-[17px] font-extrabold text-[#0F1419] md:inline-flex"
                >
                  <WhatsAppIcon />
                  Chat on WhatsApp
                </WhatsAppButton>
              </div>
              <div className="mx-auto w-full max-w-[280px] md:max-w-none">
                <LabTourVideo />
              </div>
            </div>
          </section>
        </HideInSouth>

        {/* 4 · The big idea: three parts of an AI School, all from us. Right after the
            lab tour (after the logos or the cost where there is no second video). */}
        <section className="bg-[#fff] px-5 py-14 sm:py-20" aria-labelledby="pillars-title">
          <div className="mx-auto max-w-6xl">
            <Kicker>What makes an AI school</Kicker>
            <Title id="pillars-title">
              An AI school needs three things. <span className={ACCENT}>We give you all three.</span>
            </Title>
            <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-[#4A5560]">
              Most companies sell you one piece and leave you to find the rest. With Skillship, one team does it all.
            </p>
            <ol className="mt-8 grid gap-4 lg:grid-cols-3">
              {PILLARS.map((p, i) => {
                const Icon = ICONS[p.icon];
                return (
                  <li key={p.tag} className="flex flex-col rounded-3xl bg-[#FAF7F0] p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F1419]">
                        <Icon className="h-6 w-6 text-[#F39C32]" aria-hidden />
                      </span>
                      <span className="text-[13px] font-bold uppercase tracking-[0.1em] text-[#5f6770]">
                        {i + 1} · {p.tag}
                      </span>
                    </div>
                    <p className="mt-5 text-[15px] font-bold text-[#a35c10]">
                      <span className={`${H} mr-2 text-[22px] font-extrabold`}>{p.model}</span>
                      {p.modelName}
                    </p>
                    <h3 className={`${H} mt-1 text-[24px] font-extrabold leading-tight`}>{p.title}</h3>
                    <p className="mt-1 text-[17px] text-[#4A5560]">{p.body}</p>
                    <ul className="mt-4 space-y-2">
                      {p.points.map((t) => (
                        <li key={t} className="flex gap-2 text-[16px] leading-snug">
                          <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#1f8f8e]" aria-hidden strokeWidth={3} />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ol>
            <p className={`${H} mt-8 rounded-2xl bg-[#0F1419] px-6 py-5 text-center text-[22px] font-extrabold leading-snug text-[#fff] sm:text-[28px]`}>
              Lab + Teachers + Software = <span className={ACCENT}>an AI School.</span>
            </p>
          </div>
        </section>

        {/* 7 · The 11 labs, with real photos. */}
        <section className="px-5 py-14 sm:py-20" aria-labelledby="labs-title">
          <div className="mx-auto max-w-6xl">
            <Kicker>The lab</Kicker>
            <Title id="labs-title">
              11 labs. One room. <span className={ACCENT}>Your school.</span>
            </Title>
            <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-[#4A5560]">
              These are real Skillship labs in schools today. Students build robots, fly drones and look at the stars.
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
                    <span className={`w-6 text-right text-[13px] font-bold ${lab.only ? "text-[#F39C32]" : "text-[#5f6770]"}`}>{String(i + 1).padStart(2, "0")}</span>
                    <Icon className={`h-5 w-5 shrink-0 ${lab.only ? "text-[#F39C32]" : "text-[#a35c10]"}`} aria-hidden />
                    <span className="text-[16px] font-semibold leading-snug">
                      {lab.name}
                      {lab.only && <span className="block text-[13px] font-semibold text-[#F39C32]">Only with Skillship in India</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 text-[15px] text-[#4A5560]">Plus NeoBot robotics kits and IoT sensor kits for hands-on classes.</p>
            <NextStep text="See which labs fit your rooms, in the demo." variant={variant} />
          </div>
        </section>

        {/* 8 · The PCB lab: the one nobody else has. Numbers, no product photo. */}
        <section className="bg-[#0F1419] px-5 py-16 text-[#d5d9de] sm:py-24" aria-labelledby="pcb-title">
          <div className="mx-auto max-w-4xl">
            <Kicker dark>Only with Skillship</Kicker>
            <Title id="pcb-title" dark>
              Your students will make <span className={ACCENT}>real circuit boards.</span>
            </Title>
            <p className="mt-4 max-w-[60ch] text-[17px] leading-relaxed">
              Design the board. Cut it. Solder it. Switch it on. The same steps engineers follow, inside your school. Our PCB
              Manufacturing Lab is included in your lab. No other school lab in India has one.
            </p>
            <dl className="mt-8 grid max-w-xl grid-cols-3 gap-4 border-t border-[#ffffff26] pt-6">
              {PCB_FACTS.map((f) => (
                <div key={f.label}>
                  <dt className="sr-only">{f.label}</dt>
                  <dd>
                    <span className={`${H} block text-[44px] font-extrabold leading-none text-[#fff]`}>{f.value}</span>
                    <span className="mt-1 block text-[14px] text-[#a8b0b8]">{f.label}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-[13px] text-[#8a929b]">We checked other school lab providers in Dec 2026 and found none offering this.</p>
          </div>
        </section>

        {/* 9 · Software: the Skillship app. */}
        <section className="px-5 py-14 sm:py-20" aria-labelledby="app-title">
          <div className="mx-auto max-w-6xl">
            <Kicker>The software</Kicker>
            <Title id="app-title">
              The Skillship app. <span className={ACCENT}>Your lab, in every home.</span>
            </Title>
            <p className="mt-3 max-w-[62ch] text-[17px] leading-relaxed text-[#4A5560]">
              When parents can see what their child builds, they value your school more. One app for parents, students and you. On
              iPhone, Android and the web, along with Code4AI and AI Career Copilot.
            </p>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {APP.map((a) => {
                const Icon = ICONS[a.icon];
                return (
                  <li key={a.who} className="rounded-3xl border border-[#e6dfd0] bg-[#fff] p-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FAF4E6]">
                      <Icon className="h-6 w-6 text-[#a35c10]" aria-hidden />
                    </span>
                    <h3 className={`${H} mt-4 text-[22px] font-extrabold`}>For {a.who.toLowerCase().startsWith("you") ? "you, the principal" : a.who.toLowerCase()}</h3>
                    <ul className="mt-3 space-y-2">
                      {a.points.map((t) => (
                        <li key={t} className="flex gap-2 text-[16px] leading-snug">
                          <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#1f8f8e]" aria-hidden strokeWidth={3} />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
            <NextStep text="Message us now and plan your lab for the new session." variant={variant} />
          </div>
        </section>

        {/* 13 · How it works */}
        <section className="px-5 py-14 sm:py-20" aria-labelledby="how-title">
          <div className="mx-auto max-w-6xl">
            <Kicker>How it works</Kicker>
            <Title id="how-title">
              Four steps. <span className={ACCENT}>We do the work.</span>
            </Title>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-2xl bg-[#fff] p-6">
                  <span className={`${H} text-[40px] font-extrabold leading-none text-[#F39C32]`}>{i + 1}</span>
                  <h3 className={`${H} mt-3 text-[20px] font-bold`}>{s.title}</h3>
                  <p className="mt-1 text-[16px] leading-relaxed text-[#4A5560]">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 10 · Comparison: lab companies vs school apps vs Skillship. */}
        <section className="bg-[#fff] px-5 py-14 sm:py-20" aria-labelledby="compare-title">
          <div className="mx-auto max-w-4xl">
            <Kicker>Compare</Kicker>
            <Title id="compare-title">
              Others give you a piece. <span className={ACCENT}>We give you the whole school.</span>
            </Title>
            <div className="mt-8 overflow-hidden rounded-2xl border border-[#e6dfd0]">
              <div className="grid grid-cols-[1fr_64px_64px_76px] items-end border-b border-[#e6dfd0] bg-[#FAF4E6] text-center text-[12px] font-bold leading-tight sm:grid-cols-[1fr_110px_110px_120px] sm:text-[14px]">
                <span />
                <span className="px-1 py-3 text-[#4A5560]">Lab companies</span>
                <span className="px-1 py-3 text-[#4A5560]">School apps</span>
                <span className="bg-[#0F1419] px-1 py-3 text-[#fff]">Skillship</span>
              </div>
              {COMPARE.map((c) => (
                <div key={c.row} className="grid grid-cols-[1fr_64px_64px_76px] items-center border-b border-[#efe9dc] text-center last:border-0 sm:grid-cols-[1fr_110px_110px_120px]">
                  <span className="px-4 py-3 text-left text-[15px] font-semibold leading-snug">
                    {c.row}
                    {c.note && <span className="ml-1 text-[12px] font-semibold text-[#a35c10]">({c.note})</span>}
                  </span>
                  <span className="py-3">
                    <MarkCell m={c.lab} />
                  </span>
                  <span className="py-3">
                    <MarkCell m={c.app} />
                  </span>
                  <span className="bg-[#f3fbfb] py-3">
                    <MarkCell m={c.us} us />
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-[#5f6770]">
              From each company&apos;s public website and app listings, checked Oct–Dec 2026. &ldquo;Some&rdquo; means some companies offer it.
            </p>
          </div>
        </section>

        {/* 11 · Two promises. */}
        <section className="px-5 py-14 sm:py-20" aria-labelledby="promise-title">
          <div className="mx-auto max-w-5xl">
            <Kicker>Our promise</Kicker>
            <Title id="promise-title">
              Two promises, <span className={ACCENT}>in writing.</span>
            </Title>
            <ul className="mt-8 grid gap-4 md:grid-cols-2">
              {PROMISES.map((p) => (
                <li key={p.title} className="rounded-3xl border-2 border-[#0F1419] bg-[#fff] p-6 sm:p-8">
                  <ShieldCheck className="h-9 w-9 text-[#1f8f8e]" aria-hidden />
                  <h3 className={`${H} mt-4 text-[26px] font-extrabold leading-tight`}>
                    {p.title} <span className={ACCENT}>{p.accent}</span>
                  </h3>
                  <p className="mt-3 text-[17px] leading-relaxed text-[#4A5560]">{p.body}</p>
                </li>
              ))}
            </ul>
            <NextStep text="Hold us to both. It starts with a demo." variant={variant} />
          </div>
        </section>

        {/* 12 · Testimonials (shown once Skillship gives real, approved quotes). */}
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

        {variant !== "cost" && <CostSection variant={variant} />}

        {/* 12 · Why now: three dated facts, last thing before the FAQ. Real urgency,
            no countdown tricks. */}
        <section className="bg-[#fff] px-5 py-14 sm:py-20" aria-labelledby="now-title">
          <div className="mx-auto max-w-6xl">
            <Kicker>Why now</Kicker>
            <Title id="now-title">
              AI is now part of school. <span className={ACCENT}>Is yours ready?</span>
            </Title>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {WHY_NOW.map((w) => (
                <li key={w.big} className="rounded-2xl border border-[#e6dfd0] bg-[#FAF7F0] p-6">
                  <p className={`${H} text-[34px] font-extrabold leading-none text-[#0F1419]`}>{w.big}</p>
                  <p className="mt-3 text-[17px] leading-relaxed">{w.body}</p>
                  <p className="mt-3 text-[13px] text-[#5f6770]">Source: {w.source}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 max-w-[60ch] text-[17px] leading-relaxed text-[#4A5560]">
              The schools that move first win the parents who are asking. The ones that wait end up with a rushed lab.
            </p>
          </div>
        </section>

        {/* 14 · FAQ: native details elements, no script. */}
        <section className="px-5 py-14 sm:py-20" aria-labelledby="faq-title">
          <div className="mx-auto max-w-3xl">
            <Kicker>Questions</Kicker>
            <Title id="faq-title">What principals ask us</Title>
            <div className="mt-6 divide-y divide-[#e6dfd0] border-y border-[#e6dfd0]">
              {FAQ.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="text-2xl leading-none text-[#a35c10] transition-transform group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="pb-5 text-[17px] leading-relaxed text-[#4A5560]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 15 · The question again, with the form. */}
        <section className="bg-[#0F1419] px-5 py-16 sm:py-24" aria-labelledby="final-title">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
            <div className="text-[#d5d9de]">
              <Kicker dark>One step</Kicker>
              <Title id="final-title" dark>
                Your AI school starts <span className={ACCENT}>with one demo.</span>
              </Title>
              <div className="mt-4">
                <OfferBanner variant={variant} position="offer_final" />
              </div>
              <p className="mt-4 max-w-[48ch] text-[17px] leading-relaxed">
                Message us on WhatsApp, or ask for a call back. We reply {CONTACT.callbackPromise} and fix a time that suits you.
              </p>
            </div>
            <div className="w-full max-w-md">
              <HeroActions variant={variant} position="final" />
            </div>
          </div>
        </section>
      </main>

      {/* Footer: who we are, for owners who check and for Google's review. */}
      <footer className="border-t border-[#ffffff14] bg-[#0F1419] px-5 pb-28 pt-8 text-sm leading-relaxed text-[#a8b0b8] lg:pb-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
          <span>© {new Date().getFullYear()} {CONTACT.legalName}</span>
          <span>{CONTACT.address}</span>
          <a href={`mailto:${CONTACT.email}`} className="hover:text-[#fff]">{CONTACT.email}</a>
          <a href="/privacy" target="_blank" rel="noopener" className="hover:text-[#fff]">Privacy</a>
          <a href="/terms" target="_blank" rel="noopener" className="hover:text-[#fff]">Terms</a>
        </div>
      </footer>

      <StickyCta variant={variant} />
      <WhatsAppForm variant={variant} />
    </div>
  );
}
