/*
 * File:    frontend/src/components/lp/content.ts
 * Purpose: Copy and settings for the Google Ads landing page /lp/school-lab.
 * Owner:   Navanish
 *
 * Every claim here was checked against Skillship's own sales files or
 * approved by Skillship. Change claims only after Skillship approves:
 *   - No prices and never "free" (the demo is charged; the call explains it).
 *   - Never "CBSE-approved" (CBSE approves no vendor).
 *   - "India's only PCB Manufacturing Lab in schools" always with its basis line.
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

export const HERO: Record<Variant, { headline: string; sub: string }> = {
  "skill-lab": {
    headline: "Your CBSE Composite Skill Lab, set up and run for you",
    sub: "CBSE: every affiliated school needs a Composite Skill Lab by 22 Aug 2027. We install the lab, place a trained Skillship trainer on your campus and run the classes.",
  },
  lab: {
    headline: "A complete robotics and STEM lab for your school, run by our trainer",
    sub: "AI, robotics, drones, coding and 3D printing in one lab. We install it, place a trained Skillship trainer on your campus and run the classes.",
  },
};

export const PROOF_CHIPS = ["100+ schools", "50,000+ students", "Trainer on campus"];

export const GETS = [
  {
    title: "The lab",
    body: "AI, robotics, drones, space tech, coding, electronics and 3D printing, set up in your school.",
  },
  {
    title: "The trainer",
    body: "A trained Skillship trainer on your campus runs the lab classes.",
  },
  {
    title: "The curriculum",
    body: "Class-wise lessons and projects, with Code4AI for coding practice.",
  },
  {
    title: "Upkeep and support",
    body: "Maintenance, 24x7 support and training for your teachers.",
  },
];

export const PCB_STEPS = ["Explore", "Plan", "Design", "Fabricate", "Assemble", "Test"];

export const APP_TILES = [
  { who: "Management", body: "Class and student tracking", upcoming: false },
  { who: "Teachers", body: "AI quiz generator", upcoming: false },
  { who: "Students", body: "Code4AI projects and an AI tutor at home", upcoming: false },
  { who: "Parents", body: "A report of what their child built", upcoming: true },
];

export const STEPS = [
  { title: "Book a demo.", body: `We call you ${CONTACT.callbackPromise}.` },
  { title: "Demo", body: "of the lab and the programme for you and your team." },
  { title: "Plan and agreement", body: "for your room and your timetable." },
  { title: "Lab installed, trainer placed,", body: "classes start." },
];

export const FAQ = [
  {
    q: "Do we need our own teachers for the lab?",
    a: "No. A trained Skillship trainer runs the lab classes on your campus. We also train your teachers so they can support the programme.",
  },
  {
    q: "How much space does the lab need?",
    a: "We look at your rooms during the demo and plan the lab around the space you have.",
  },
  {
    q: "How is it paid for?",
    a: "A monthly fee per student. You get a written plan and quote after the demo.",
  },
  {
    q: "Which boards and classes is it for?",
    a: "CBSE, ICSE and state-board schools, from Class 1 to Class 12.",
  },
  {
    q: "Does it meet CBSE's Composite Skill Lab requirement?",
    a: "Yes. A Skillship lab meets the requirement in CBSE circular Skill-75/2024, and we run it for you. We walk you through it in the demo.",
  },
  {
    q: "What happens in the demo?",
    a: "We show you the lab, the kits and the programme, and answer your questions. Our team explains the details when we call you.",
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
  "Other",
];

export const ROLES = [
  { value: "principal", label: "Principal" },
  { value: "owner-trustee", label: "Owner / Trustee" },
  { value: "director", label: "Director" },
  { value: "teacher", label: "Teacher / Coordinator" },
  { value: "parent-student", label: "Parent / Student" },
];

export const BOARDS = [
  { value: "cbse", label: "CBSE" },
  { value: "icse", label: "ICSE" },
  { value: "state-board", label: "State board" },
  { value: "other", label: "Other" },
];

export const SIZES = [
  { value: "up-to-250", label: "Up to 250" },
  { value: "251-500", label: "251–500" },
  { value: "501-1000", label: "501–1,000" },
  { value: "1000-plus", label: "1,000+" },
  { value: "group-3-plus", label: "Group of 3+ schools" },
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
];
