/*
 * File:    frontend/src/components/lp/content.ts
 * Purpose: Copy and settings for the Google Ads landing page /lp/school-lab.
 * Owner:   Navanish
 *
 * Written for one reader: a principal or school owner who just searched for a
 * lab. Every claim here was checked against Skillship's own sales files or
 * approved by Skillship. Change claims only after Skillship approves:
 *   - No prices and never "free" (the demo is charged; the call explains it).
 *   - Never "CBSE-approved" (CBSE approves no vendor).
 *   - "India's only PCB Manufacturing Lab in schools" always with its basis line.
 *   - Lab count is "11 labs" (Skillship's decision, 16 Dec 2026).
 *   - Upcoming app features always carry a star.
 */

export type Variant = "skill-lab" | "lab";

export function toVariant(v: string | string[] | undefined): Variant {
  return v === "skill-lab" ? "skill-lab" : "lab";
}

export const CONTACT = {
  phoneDisplay: "+91 93684 08577",
  phoneHref: "tel:+919368408577",
  whatsappHref: `https://wa.me/919368408577?text=${encodeURIComponent(
    "Hello Skillship, I am from a school and would like to book a demo."
  )}`,
  email: "info@skillship.in",
  address: "Tajganj, Agra, Uttar Pradesh 282006",
  legalName: "Skillship Edutech",
  callbackPromise: "within 1 hour (7 am to 10 pm)",
};

/**
 * The headline repeats what the principal searched. Ad group
 * "CBSE Composite Skill Lab" → ?v=skill-lab; ad group "Robotics, AI and STEM
 * lab" → ?v=lab. Keep both in step with the ad headlines.
 */
export const HERO: Record<
  Variant,
  { eyebrow: string; lead: string; accent: string; tail: string; sub: string }
> = {
  "skill-lab": {
    eyebrow: "For CBSE principals and school owners",
    lead: "Your CBSE Composite Skill Lab,",
    accent: "set up and run",
    tail: " for you.",
    sub: "Every CBSE school needs one by 22 Aug 2027. We set up 11 labs in your school, place a trained trainer on your campus and run the classes.",
  },
  lab: {
    eyebrow: "For principals and school owners",
    lead: "An AI and robotics lab for your school,",
    accent: "set up and run",
    tail: " by us.",
    sub: "11 labs in one room, from robotics and drones to India's only PCB lab for schools. We set it up, place a trained trainer on your campus and run the classes.",
  },
};

export const STATS = [
  { value: "100+", label: "schools" },
  { value: "50,000+", label: "students" },
  { value: "11", label: "labs in one room" },
];

/** What the lab does for the school, not only for students. */
export const SCHOOL_GAINS = [
  {
    icon: "school",
    title: "A reason parents choose you",
    body: "Drones, robots, a humanoid and a telescope that parents see on your campus tour and in your admission ads.",
  },
  {
    icon: "check",
    title: "CBSE Composite Skill Lab, done",
    body: "Ready for the 22 Aug 2027 deadline, with the curriculum to run it.",
  },
  {
    icon: "users",
    title: "No extra load on your teachers",
    body: "Our trained trainer teaches the lab classes on your campus. Your staff only add them to the timetable.",
  },
  {
    icon: "chart",
    title: "You see every class",
    body: "Class and student tracking for the principal and management, on your phone.",
  },
  {
    icon: "wrench",
    title: "We look after the lab",
    body: "Maintenance, 24x7 support and training for your teachers are part of the plan.",
  },
  {
    icon: "compass",
    title: "Students build real things",
    body: "Real projects every week, plus AI Career Copilot to help each student plan a career.",
  },
];

/**
 * The 11 labs: the Phase II and III stations from Skillship's phase comparison
 * chart (decision of 16 Dec 2026, same list as the brochure). Kits (NeoBot,
 * IoT sensors, Code4AI) are mentioned separately, not counted as labs.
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

/** Typical school lab vendor vs Skillship, from our competitor research (Dec 2026). */
export const COMPARE = [
  { row: "Who teaches the classes", them: "Your teachers, after a short training", us: "Our trained trainer, on your campus" },
  { row: "How you pay", them: "Buy the equipment upfront", us: "One monthly fee per student" },
  { row: "Repairs and upkeep", them: "Extra cost, often a yearly contract", us: "Included" },
  { row: "School app", them: "Not included", us: "Tracking for management, quizzes for teachers, projects for students" },
  { row: "PCB Manufacturing Lab", them: "Not offered", us: "Included in the Premium lab" },
];

export const STEPS = [
  { title: "Book a demo", body: `We call you ${CONTACT.callbackPromise}.` },
  { title: "See the lab", body: "A demo of the lab and the programme for you and your team." },
  { title: "Your plan", body: "A written plan and quote for your rooms and timetable." },
  { title: "Classes start", body: "We install the lab, place the trainer and start teaching." },
];

export const FAQ = [
  {
    q: "Does it meet CBSE's Composite Skill Lab requirement?",
    a: "Yes. A Skillship lab meets the requirement in CBSE circular Skill-75/2024, and we run it for you. We walk you through it in the demo.",
  },
  {
    q: "Do we need to hire a teacher for the lab?",
    a: "No. A trained Skillship trainer runs the lab classes on your campus. We also train your teachers so they can support the programme.",
  },
  {
    q: "How is it paid for?",
    a: "A monthly fee per student, with the lab, trainer, curriculum and upkeep in one plan. You get a written plan and quote after the demo.",
  },
  {
    q: "How much space does the lab need?",
    a: "We look at your rooms during the demo and plan the lab around the space you have.",
  },
  {
    q: "Which boards and classes is it for?",
    a: "CBSE, ICSE and state-board schools, from Class 1 to Class 12.",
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
 * Videos: set a src (a file under /public/lp/) once Skillship sends them.
 * Each section stays hidden while its src is empty.
 */
export const VIDEOS = {
  // IMG_7932 reel (80 s, vertical): the Aug 2027 deadline, the 11 labs, and
  // "lab setup, dedicated instructors, AI enabled software". 97 MB → 5.5 MB.
  lab: { src: "/lp/csl-reel.mp4", poster: "/lp/csl-reel-poster.webp", title: "Watch · 80 seconds" },
  founder: { src: "", poster: "", title: "A word from our founder" },
};

/**
 * Principal testimonials: add only real quotes with Skillship's permission
 * (name, role, school, city). The section stays hidden while this is empty.
 */
export const TESTIMONIALS: { quote: string; name: string; role: string; school: string }[] = [];
