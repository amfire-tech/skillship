/*
 * File:    frontend/src/components/lp/content.ts
 * Purpose: Copy and settings for the Google Ads landing page /lp/school-lab.
 * Owner:   Navanish
 *
 * Written for one reader: a principal or school owner who just searched for a
 * lab. Short sentences, everyday words, one idea per line.
 * Rules (Skillship's decisions; change only with their yes):
 *   - Price: only "plans from ₹99 per student a month" (Harsh's OK, 21 Dec
 *     2026). No other price or payment terms. Exact price when we talk.
 *   - "Free" only in "Free offline demo at your school", and only for
 *     Ahmedabad, Surat and Vadodara (same as the Meta ads, 21 Dec 2026).
 *   - The lab "meets CBSE's Composite Skill Lab requirements" (confirmed by
 *     Skillship 21 Dec 2026). Never "CBSE-approved" (CBSE approves no
 *     vendor), never "compulsory", never tie the CBSE line to ₹99.
 *   - "11 labs", never 18. PCB: "India's only" with its basis line.
 *   - Never "guaranteed". Never say when the app or software will be ready.
 *   - No call button: the page offers WhatsApp, or a call back from us.
 */

export type Variant = "skill-lab" | "lab" | "cost";

export function toVariant(v: string | string[] | undefined): Variant {
  return v === "skill-lab" || v === "cost" ? v : "lab";
}

export const CONTACT = {
  // The number the Meta ads use and the team answers (Navanish, 21 Dec 2026:
  // on this page only; the rest of skillship.in keeps 93684 08577).
  phoneDisplay: "+91 93156 12176",
  whatsappNumber: "919315612176",
  email: "info@skillship.in",
  address: "41/143 E-5, Near Shilpgram, Tajmahal Road, Agra, Uttar Pradesh 282006",
  legalName: "Skillship Edutech",
  // No hours anywhere on the page: people message at night too (Navanish, 26 Dec 2026).
  anyTime: "Message us any time, day or night.",
};

/**
 * The headline repeats what the principal searched. Ad group "CSL buyers" →
 * ?v=skill-lab; "Robotics lab" → ?v=lab; "Lab cost" → ?v=cost. Keep all three
 * in step with the ad headlines. Short: on a phone the headline, the offer and
 * the founder video have to share the first screen.
 */
export const HERO: Record<Variant, { eyebrow: string; lead: string; accent: string; sub: string }> = {
  "skill-lab": {
    eyebrow: "For CBSE principals and school owners",
    lead: "CBSE Composite Skill Lab for your school.",
    accent: "We build it. We run it.",
    sub: "The lab, a trained teacher and AI software, from one team. Ready before CBSE's 22 Aug 2027 deadline.",
  },
  lab: {
    eyebrow: "For principals and school owners",
    lead: "Robotics and AI lab for your school.",
    accent: "We build it. We run it.",
    sub: "The lab, a trained teacher and AI software, from one team. Your school becomes an AI school.",
  },
  cost: {
    eyebrow: "For principals and school owners",
    lead: "What does a lab cost for your school?",
    accent: "Ask us on WhatsApp.",
    sub: "Composite skill, robotics, AI or STEM lab: tell us your number of students and which labs you want.",
  },
};

export const HERO_POINTS = ["11 labs in one room", "A trained teacher on your campus", "AI software for students, teachers and parents"];

/** The form's opening question: one easy tap before the details. */
export const QUESTION: Record<
  Variant,
  { ask: string; note: string; answers: { value: string; label: string; reply: string }[] }
> = {
  "skill-lab": {
    ask: "Is your school ready for CBSE's 22 Aug 2027 deadline?",
    note: "The date is fixed. Starting early makes it easy.",
    answers: [
      { value: "not-ready", label: "Not yet. Help us get ready.", reply: "Good call. Let's get you ready." },
      { value: "started", label: "We've started. Show us more.", reply: "Great. Let's see what's missing." },
      { value: "exploring", label: "Just looking for now.", reply: "No problem. See what would fit your school." },
    ],
  },
  cost: {
    ask: "Do you want to know the cost for your school?",
    note: "It depends on your students and the labs you choose.",
    answers: [
      { value: "yes-soon", label: "Yes, we plan to buy.", reply: "Let's work it out for your school." },
      { value: "deciding", label: "Maybe. Help us decide.", reply: "We'll help you pick the right plan." },
      { value: "exploring", label: "Just looking for now.", reply: "No problem. See what would fit your school." },
    ],
  },
  lab: {
    ask: "Do you want an AI lab running in your school next session?",
    note: "The new session starts in April. Good labs take time to plan.",
    answers: [
      { value: "yes-soon", label: "Yes, as soon as we can.", reply: "Let's make it happen." },
      { value: "deciding", label: "Maybe. Help us decide.", reply: "We'll help you pick the right plan." },
      { value: "exploring", label: "Just looking for now.", reply: "No problem. See what would fit your school." },
    ],
  },
};

export const STATS = [
  { value: "100+", label: "schools" },
  { value: "50,000+", label: "students" },
  { value: "11", label: "labs in one room" },
];

/** Why now: three facts, each with its source. */
export const WHY_NOW = [
  { big: "22 Aug 2027", body: "CBSE's date for every school to have a Composite Skill Lab.", source: "CBSE circulars Skill-75/2024 and Skill-13/2026" },
  { big: "2026–27", body: "The year CBSE brings computational thinking and AI into its classes.", source: "CBSE circular Acad-15/2026" },
  { big: "Today", body: "Schools are already showing robotics labs in their admission ads.", source: "Meta Ad Library, Dec 2026" },
];

/** The three parts of an AI School and their models (from the Skillship AI School Catalogue). */
export const PILLARS = [
  {
    tag: "The lab",
    model: "IaaS",
    modelName: "Infrastructure as a Service",
    icon: "school",
    title: "11 labs in one room",
    body: "We set it up, keep it working and repair it.",
    points: ["Robotics, drones, AI, 3D printing, AR/VR and space", "Setup and upkeep included", "Safe, sturdy kits made for students"],
  },
  {
    tag: "The teachers",
    model: "TaaS",
    modelName: "Training as a Service",
    icon: "users",
    title: "A trained teacher on your campus",
    body: "And your own teachers trained in AI.",
    points: ["Our trainer teaches the lab classes", "Teacher training in school and online", "Certificates for your teachers"],
  },
  {
    tag: "The software",
    model: "SaaS",
    modelName: "Software as a Service",
    icon: "code",
    title: "AI software for everyone",
    body: "For students, teachers and management.",
    points: ["Code4AI: coding and AI projects", "AI Career Copilot: a career plan for every student", "AI tutor at home, quiz maker for teachers"],
  },
];

/** The yes/no self-check. Every "no" is something Skillship fills. */
export const CHECKS = [
  "A working AI or robotics lab",
  "A trained teacher to run it",
  "Your teachers trained in AI",
  "AI software students use at school and at home",
  "A way for parents to see what their child builds",
  "Ready for CBSE's 22 Aug 2027 deadline",
];

/**
 * The 11 labs: the Phase II and III stations from Skillship's phase comparison
 * chart (decision of 16 Dec 2026, same list as the brochure).
 */
export const LABS = [
  { name: "Drone Technology Lab", icon: "drone" },
  { name: "Aeromodelling Lab", icon: "plane" },
  { name: "3D Printing & Prototyping Lab", icon: "box" },
  { name: "Space Technology Lab", icon: "rocket" },
  { name: "AR / VR Learning Lab", icon: "glasses" },
  { name: "AI Humanoid Robot Lab", icon: "humanoid" },
  { name: "Robotic Hand Lab", icon: "hand" },
  { name: "Robotics & Soccer Arena", icon: "trophy" },
  { name: "Soldering & Electronics Station", icon: "zap" },
  { name: "Innovation Tools Station", icon: "wrench" },
  { name: "PCB Manufacturing Lab", icon: "circuit", only: true },
];

export const PCB_FACTS = [
  { value: "19", label: "projects" },
  { value: "6", label: "steps, design to test" },
  { value: "10", label: "sensor kits" },
];

/** The Skillship app (Skillship 2.0 proposal). No dates on the page. */
export const APP = [
  {
    who: "Parents",
    icon: "heart",
    points: ["A monthly report of their child's lab work, in their own language", "Every project saved in one portfolio", "Certificates to share on WhatsApp"],
  },
  {
    who: "Students",
    icon: "code",
    points: ["Code at home, from blocks to Python", "The All-India AI Olympiad and a national rank", "Help with doubts, any time"],
  },
  {
    who: "You, the principal",
    icon: "chart",
    points: ["A one-click CBSE CT & AI pack for inspections", "Skills on every report card", "An “AI-Ready School” badge for your admission ads"],
  },
];

/**
 * Skillship vs lab companies vs school apps. From each company's public
 * website and app listings (Skillship 2.0 proposal, Oct–Nov 2026, and our
 * competitor research, Dec 2026). "part" = some companies offer it.
 */
export type Mark = "yes" | "part" | "no";
export const COMPARE: { row: string; lab: Mark; app: Mark; us: Mark; note?: string }[] = [
  { row: "AI, robotics and STEM lab in your school", lab: "yes", app: "no", us: "yes" },
  { row: "A trained teacher on your campus", lab: "part", app: "no", us: "yes" },
  { row: "Lab, teachers and software from one team", lab: "part", app: "no", us: "yes" },
  { row: "AI software for students", lab: "part", app: "part", us: "yes" },
  { row: "AI career plan for every student", lab: "no", app: "no", us: "yes" },
  { row: "Parent app with a monthly lab report", lab: "no", app: "yes", us: "yes" },
  { row: "Project portfolio for every child", lab: "no", app: "no", us: "yes" },
  { row: "One-click CBSE CT & AI proof pack", lab: "no", app: "no", us: "yes" },
  { row: "PCB Manufacturing Lab", lab: "no", app: "no", us: "yes" },
  { row: "Repairs and upkeep included", lab: "part", app: "no", us: "yes" },
];

export const PROMISES = [
  {
    title: "The best price",
    accent: "in the market.",
    body: "Compare us with anyone for the same lab, teachers and software. You won't find a better price.",
  },
  {
    title: "Quality we",
    accent: "stand behind.",
    body: "If the lab, the teacher or the classes fall short of what we agreed, we put it right at our cost.",
  },
];

export const STEPS = [
  { title: "Message us", body: `Tell us about your school. ${CONTACT.anyTime}` },
  { title: "We meet or talk", body: "We learn what your school needs and answer your questions." },
  { title: "Get your plan", body: "Made for your rooms, timetable and classes." },
  { title: "Classes start", body: "We set up the lab, place the teacher and begin." },
];

export const FAQ = [
  {
    q: "Does it cover CBSE's Composite Skill Lab?",
    a: "It covers the machines-and-materials and AI parts that CBSE circular Skill-75/2024 asks for, and we run them for you. When we talk, we map it to your school's skill subjects.",
  },
  {
    q: "What does it cost?",
    a: "Plans start from ₹99 per student a month. Your exact price depends on your school and the labs you choose, so we share it when we talk. One promise: you get the best price in the market.",
  },
  {
    q: "Do we need to hire a teacher for the lab?",
    a: "No. A trained Skillship teacher runs the lab classes on your campus. We also train your teachers in AI.",
  },
  {
    q: "What software comes with it?",
    a: "Code4AI for coding and AI projects, AI Career Copilot for a career plan for every student, and the Skillship app for parents, students and principals, on iPhone, Android and the web.",
  },
  {
    q: "How much space does the lab need?",
    a: "One room. We look at your rooms with you and plan the lab around the space you have.",
  },
  {
    q: "Which boards is it for?",
    a: "CBSE, ICSE and state-board schools. We plan the classes and age groups with you.",
  },
  {
    q: "Can we see the lab before we decide?",
    a: "Yes. If you're still not sure after we talk, ask us for a demo.",
  },
];

export const CITIES = [
  "Ahmedabad",
  "Vadodara",
  "Surat",
  "Bengaluru",
  "Hyderabad",
  "Delhi",
  "Mumbai",
  "Udaipur",
  "Jamshedpur",
  "Agra",
  "Pune",
  "Other city",
];

export const ROLES = [
  { value: "principal", label: "Principal" },
  { value: "owner-trustee", label: "Owner / Trustee" },
  { value: "director", label: "Director" },
  { value: "other", label: "Other" },
];

/** School logos already shown on skillship.in (Skillship approved logo use). */
export const LOGOS = [
  "/schools/logo-01.jpg",
  "/schools/logo-02.webp",
  "/schools/logo-03.png",
  "/schools/logo-04.jpg",
  "/schools/logo-05.webp",
  "/schools/logo-06.webp",
  "/schools/logo-07.webp",
  "/schools/logo-08.webp",
  "/schools/logo-09.webp",
  "/schools/logo-10.webp",
  "/schools/logo-11.webp",
  "/schools/logo-12.webp",
];

/**
 * These three cities keep the free offline demo. Every other city is offered a
 * plan, and a demo only if still unsure (Navanish, 26 Dec 2026).
 */
export const GUJARAT_CITIES = ["Ahmedabad", "Surat", "Vadodara"];
/**
 * The Google Ads campaign whose ads say "Free demo". It shows only in those
 * three cities, so its clicks keep the promise even when Google can't name the
 * visitor's city. (`utm_campaign={campaignid}` in the ads' URL suffix.)
 */
export const FREE_DEMO_CAMPAIGN_ID = "24657069962";
/** Hindi founder video: never shown in these cities (decision of 19 Dec 2026). */
export const NO_FOUNDER_VIDEO_CITIES = ["Bengaluru", "Hyderabad"];

export type Offer = { big: string; rest: string };
export const OFFER: Record<"gujarat" | "other", Offer> = {
  gujarat: {
    big: "FREE",
    rest: "offline demo at your school",
  },
  other: {
    big: "",
    rest: "Get the right plan for your school",
  },
};

/** The CBSE line (Skillship confirmed the lab meets the rule, 21 Dec 2026). */
export const CBSE_LINE = "Skillship's lab meets CBSE's Composite Skill Lab requirements, and goes beyond them.";

/** The three details asked before WhatsApp opens (WhatsAppForm.tsx). */
export type Details = { name: string; phone: string; school: string };

const WANT: Record<Variant, string> = {
  "skill-lab": "We want to set up a Composite Skill Lab in our school. Please suggest the right plan for us.",
  lab: "We want to set up a robotics and AI lab in our school. Please suggest the right plan for us.",
  cost: "We want to set up a lab in our school. Please share the right plan and its cost for us.",
};

/**
 * The typed WhatsApp message, with the visitor's name and school already in
 * it, so they only tap Send. It asks for a meeting on the plan and never
 * mentions a demo: the team closes in the meeting, and offers a demo only to
 * a school that is still unsure (Navanish, 26 Dec 2026). The ref ties the
 * chat to the lead and its ad click.
 */
export function whatsappMessage(o: { variant: Variant; ref?: string; details?: Details | null }) {
  const hello = o.details ? `Hi Skillship, I'm ${o.details.name} from ${o.details.school}.` : "Hi Skillship,";
  const text = `${hello}\n\n${WANT[o.variant]} When can we meet or talk?`;
  return o.ref ? `${text}\n\nRef ${o.ref}` : text;
}

/**
 * The two videos from the Meta ads (21 Dec 2026), with burned-in captions, so
 * they work muted. "G" ends with the free offline demo (Gujarat), "A" with
 * "Get a demo". All show and say "plans from ₹99" (Harsh's OK, 21 Dec 2026).
 * H.264, on the VPS disk (/root/skillship-downloads/lp/), served by nginx at
 * /media-lp/, not in git. Locally: frontend/public/media-lp/.
 */
export const VIDEOS = {
  /** Founder, 49 s, Hindi, the full 9:16 frame (720x1280, ~4.9 MB). First on the page. */
  founder: {
    gujarat: { src: "/media-lp/founder-G-9x16.mp4", poster: "/lp/founder-poster-9x16.webp" },
    other: { src: "/media-lp/founder-A-9x16.mp4", poster: "/lp/founder-poster-9x16.webp" },
  },
  /** Lab tour, 32 s, 9:16 (540x960, ~2.7 MB). Further down the page; first in Bengaluru and Hyderabad. */
  tour: {
    gujarat: { src: "/media-lp/lab-tour-G.mp4", poster: "/lp/lab-tour-G-poster.webp" },
    other: { src: "/media-lp/lab-tour-A.mp4", poster: "/lp/lab-tour-A-poster.webp" },
  },
};

/** The only price on the page. Always "per student a month"; never "₹99 a month" alone. */
export const PRICE = { before: "Plans from", big: "₹99", after: "per student a month" };

/** What the exact price depends on. */
export const COST_FACTORS = [
  { title: "Your students", body: "How many students will use the lab." },
  { title: "Your labs", body: "Which plan you choose. The higher plans have more labs." },
  { title: "Your room", body: "The room you have, and what is already in it." },
];

/**
 * Principal testimonials: add only real quotes with Skillship's permission
 * (name, role, school, city). The section stays hidden while this is empty.
 */
export const TESTIMONIALS: { quote: string; name: string; role: string; school: string }[] = [];
