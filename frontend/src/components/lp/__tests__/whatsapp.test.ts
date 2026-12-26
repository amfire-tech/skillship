/*
 * File:    frontend/src/components/lp/__tests__/whatsapp.test.ts
 * Purpose: The typed WhatsApp message, phone clean-up, and keeping a lead
 *          until the server has it.
 * Owner:   Navanish
 */
import { whatsappMessage } from "../content";
import { cleanPhone, readDetails, resendUnsent, saveLead } from "../whatsapp";

const details = { name: "Test Lead", phone: "9000000001", school: "Test School" };
const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

test("message carries the name, school and ref", () => {
  expect(whatsappMessage({ gujarat: false, variant: "lab", ref: "G-4K7Q", details })).toBe(
    "Hi Skillship, I'm Test Lead from Test School.\n\nI'd like a demo of your robotics and AI lab at our school. Which day can you come?\n\nRef G-4K7Q"
  );
});

test('"free" only for the three Gujarat cities', () => {
  for (const variant of ["lab", "skill-lab", "cost"] as const) {
    expect(whatsappMessage({ gujarat: false, variant, details })).not.toMatch(/free/i);
    expect(whatsappMessage({ gujarat: true, variant, details })).toMatch(/free offline demo/);
  }
});

test.each(["98765 43210", "+91 98765-43210", "919876543210", "09876543210"])("cleans %s", (raw) => {
  expect(cleanPhone(raw)).toBe("9876543210");
});

test("a lead that didn't reach the server is sent again", async () => {
  const fetchMock = jest.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ ok: true, status: 201 });
  global.fetch = fetchMock as unknown as typeof fetch;
  saveLead(details, "lab");
  await flush();
  expect(readDetails()).toEqual(details);
  resendUnsent();
  await flush();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(fetchMock.mock.calls[1][1].body).toBe(fetchMock.mock.calls[0][1].body);
  resendUnsent();
  await flush();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
