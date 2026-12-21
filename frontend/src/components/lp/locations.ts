/*
 * File:    frontend/src/components/lp/locations.ts
 * Purpose: Google's location IDs for the campaign's 11 cities, so the page can
 *          show the offer for the visitor's city.
 * Owner:   Navanish
 *
 * The ads add `loc={loc_physical_ms}` to the URL. Google fills in the most
 * exact place it knows, which is often a PIN code or an area, not the city
 * itself. So each city lists its own ID plus its PIN codes and areas, from
 * Google's geotargets-2026-10-06.csv.
 *
 * Each list is sorted; every number is the difference from the one before it,
 * in base 36 (keeps ~900 IDs under 4 KB).
 */

const PACKED: Record<string, string> = {
  Ahmedabad: "lll5 4smhk 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1st7 1 1 1 1 1 1 1 1 2 1 1 1 1 1 1 4v1 1 1 1 1 1 1ji 1 jom 1 2kn4 6r 4r 1r 2i 8 7 3f t v 28 g 20 h 1j 2j 13 5 43 2x 3x 70 1h p 1j 4 b i 1a d 1k 7 35 1m y i 3g e q 11 19 2 1q 3a 1a 1d 1j 1c 1w j i s 1r 1g 2l c 3l 28 u 2s 12 p 3u 5o n 26",
  Surat: "lllc 4smu5 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1slo 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 4ro 1 1 1j7 1 joa 1 1ir 2j9s 3x 4l c 38 4g 1n 56 o 17 k 1l d v m 2j n 1l b 4e 1s 2j z 6x 2a 55 4c 3w 8 2e 1t 41 44 a 26 1j 8 g 96 f 11 1k 1s 18 r 41 38 f 4 1f t 20",
  Vadodara: "llld 4uffa 1 1 1 1 1 1 4so 1 1 1 1 1 1j7 1 1 1 1 jod 1 1id 2jlb 6 2n 3 1j 4u 3i a 3 22 k 37 c 11 27 v 2h 2h s 3p b 2m i 2z i p a r 23 11 1y 12 m 1k 7 7 2u v o u 3o k v a 2o 3i 1d 9f 6i 3y 1f 1b 3l 2v 1c",
  Bengaluru: "lllk 4smoc 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 2 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1u1l 39lp 1u pj bc 63 32 hf 8o py",
  Hyderabad: "llks 4smst 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1tfy 1 1 1 1 47k 1 l4x dqd 11b9 15xd 4 o 2x 38 77 y 6s a 3 79 4g 3q 3f bq 6s 23 3a 90 6i fy",
  Delhi: "fs8 l5sv 4smf8 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 aen 2dox 7ww 1ek d99 7xq 1ih 1jyp fp j4 i8 jy dx 12",
  Mumbai: "llm1 4smtw 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 2 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 53se n6 d9 12 a 57 a8 40 1u c3 2w 6o",
  Udaipur: "llmo 4ueyl 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 52g 1 1 1 1 1 1 1 1 1 1 1l4 1 1 1 1 1 1 jng 1 1 1 1 1 1 rg",
  Jamshedpur: "lll0 4ujgw 1 1 1 1 1 1 1 1 1 1 1 1 1 31f 1 jhd",
  Agra: "5drg7 28zz 1 1 1 1 1 56j 1mc jn3 3oa 1gbx",
  Pune: "llm4 4smqh 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1srz 3avr 1x fr 2t a3 1v 5 3w 2c 2 97 v cn n 4n 4k mf 4y ah 6",
};

const CITY_BY_ID = new Map<string, string>();
for (const [city, packed] of Object.entries(PACKED)) {
  let id = 0;
  for (const step of packed.split(" ")) {
    id += parseInt(step, 36);
    CITY_BY_ID.set(String(id), city);
  }
}

/** The campaign city for a Google location ID, or "" when it is not one. */
export function cityForLocation(id: string | undefined): string {
  return CITY_BY_ID.get(id ?? "") ?? "";
}
