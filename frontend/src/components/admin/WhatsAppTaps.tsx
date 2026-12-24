"use client";

/*
 * File:    frontend/src/components/admin/WhatsAppTaps.tsx
 * Purpose: MAIN_ADMIN list of taps on "Chat on WhatsApp" (the ads landing
 *          page), shown under Demo Requests. Each tap carries its ad click:
 *          time, keyword, city, device. When a chat arrives on WhatsApp, find
 *          the tap a minute or two before it and press "Make lead": the chat
 *          becomes a Demo Request (channel WhatsApp) with the tap's click ID,
 *          so Google leads are counted in the CRM and the Sheet.
 *          Chats with no tap (the WhatsApp button inside a Google ad ends its
 *          message in "Ref G-AD") are added with "Add WhatsApp chat".
 *          Data from /whatsapp-taps/ (apps/leads on the backend).
 * Owner:   Navanish
 */

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { API_BASE, getToken } from "@/lib/auth";

export interface WhatsAppTap {
  id: string;
  created_at: string;
  button: string;
  ref: string;
  from_google: boolean;
  utm_term: string;
  match_type: string;
  ad_group_id: string;
  city: string;
  location_id: string;
  device: string;
  landing_variant: string;
  status: "TAPPED" | "LEAD" | "NOT_A_LEAD" | "NO_CHAT";
  chat_phone: string;
  demo_request: string | null;
  notes: string;
}

const statusLabel: Record<WhatsAppTap["status"], string> = {
  TAPPED: "Waiting for chat",
  LEAD: "Lead made",
  NOT_A_LEAD: "Not a decision maker",
  NO_CHAT: "No chat came",
};

const deviceLabel: Record<string, string> = { m: "Mobile", c: "Computer", t: "Tablet" };

function when(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

const ROLES = [
  { value: "principal", label: "Principal" },
  { value: "owner-trustee", label: "Owner / Trustee" },
  { value: "director", label: "Director" },
  { value: "teacher", label: "Teacher / Coordinator" },
  { value: "other", label: "Other" },
];

const CHAT_SOURCES = [
  { value: "google-ad-button", label: "Google ad (message ends in Ref G-AD)" },
  { value: "meta-ad", label: "Meta ad (Facebook / Instagram)" },
  { value: "other", label: "Other" },
];

const EMPTY_FORM = { principalName: "", phoneNumber: "", schoolName: "", city: "", role: "principal", notes: "" };

export function WhatsAppTaps({ onLeadMade }: { onLeadMade: () => void }) {
  const toast = useToast();
  const [taps, setTaps] = useState<WhatsAppTap[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<WhatsAppTap | null>(null);
  const [adding, setAdding] = useState(false); // a chat with no tap
  const [source, setSource] = useState(CHAT_SOURCES[0].value);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const token = await getToken();
    if (!token) { setLoading(false); return; }
    try {
      const res = await fetch(`${API_BASE}/whatsapp-taps/`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setTaps(data.results ?? data ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function call(path: string, method: string, body?: unknown) {
    const token = await getToken();
    if (!token) throw new Error("Session expired");
    const res = await fetch(`${API_BASE}/whatsapp-taps/${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok && !(method === "DELETE" && res.status === 404)) throw new Error(String(res.status));
    return res;
  }

  async function setStatus(tap: WhatsAppTap, status: WhatsAppTap["status"]) {
    try {
      await call(`${tap.id}/`, "PATCH", { status });
      setTaps((prev) => prev.map((t) => (t.id === tap.id ? { ...t, status } : t)));
    } catch {
      toast("Failed to update", "error");
    }
  }

  async function remove(tap: WhatsAppTap) {
    if (!window.confirm("Delete this tap for good? Use it only for test taps.")) return;
    try {
      await call(`${tap.id}/`, "DELETE");
      setTaps((prev) => prev.filter((t) => t.id !== tap.id));
    } catch {
      toast("Failed to delete", "error");
    }
  }

  function open(tap: WhatsAppTap) {
    setActive(tap);
    setForm({ ...EMPTY_FORM, city: tap.city === "New Delhi" ? "Delhi" : tap.city });
  }

  function openAdd() {
    setAdding(true);
    setSource(CHAT_SOURCES[0].value);
    setForm(EMPTY_FORM);
  }

  function close() {
    setActive(null);
    setAdding(false);
  }

  async function makeLead() {
    if (!active && !adding) return;
    if (form.principalName.trim().length < 2 || form.phoneNumber.replace(/\D/g, "").length < 10) {
      toast("Add the name and the WhatsApp number", "error");
      return;
    }
    setSaving(true);
    try {
      if (active) await call(`${active.id}/to-lead/`, "POST", form);
      else await call("add-chat/", "POST", { ...form, source });
      toast("Lead made. It is now in Demo Requests and the Sheet.", "success");
      close();
      load();
      onLeadMade();
    } catch {
      toast("Failed to make the lead", "error");
    } finally {
      setSaving(false);
    }
  }

  const waiting = taps.filter((t) => t.status === "TAPPED").length;
  const input = "h-10 w-full rounded-lg border border-[var(--border)] bg-white px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10";

  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-[var(--foreground)]">WhatsApp taps (ads landing page)</h2>
          <p className="text-xs text-[var(--muted-foreground)]">
            A chat came in? Find the tap a minute or two before it, then press Make lead. {waiting} waiting.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={load} className="text-xs font-semibold text-primary underline">Refresh</button>
          <button onClick={openAdd} className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white">Add WhatsApp chat</button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]/30 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
              <th className="px-5 py-3">Tapped</th>
              <th className="px-5 py-3">Source / keyword</th>
              <th className="px-5 py-3">City / device</th>
              <th className="px-5 py-3">Ref</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-5 py-6 text-[var(--muted-foreground)]">Loading…</td></tr>
            ) : taps.length === 0 ? (
              <tr><td colSpan={6} className="px-5 py-6 text-[var(--muted-foreground)]">No taps yet.</td></tr>
            ) : (
              taps.map((tap) => (
                <tr key={tap.id} className="border-b border-[var(--border)]/60 last:border-0">
                  <td className="whitespace-nowrap px-5 py-3 font-semibold text-[var(--foreground)]">{when(tap.created_at)}</td>
                  <td className="px-5 py-3 text-[var(--muted-foreground)]">
                    <p className="font-semibold text-[var(--foreground)]">{tap.from_google ? "Google Ads" : "Website"}</p>
                    <p className="max-w-[260px] truncate text-xs">{tap.utm_term || "—"}</p>
                  </td>
                  <td className="px-5 py-3 text-[var(--muted-foreground)]">
                    <p>{tap.city || (tap.location_id ? `loc ${tap.location_id}` : "—")}</p>
                    <p className="text-xs">{deviceLabel[tap.device] ?? tap.device ?? ""} · {tap.button}</p>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-[var(--muted-foreground)]">{tap.ref || "—"}</td>
                  <td className="px-5 py-3">
                    <select
                      value={tap.status}
                      disabled={tap.status === "LEAD"}
                      onChange={(e) => setStatus(tap, e.target.value as WhatsAppTap["status"])}
                      className="rounded-full border border-[var(--border)] px-2.5 py-0.5 text-xs font-semibold outline-none"
                    >
                      {Object.entries(statusLabel).map(([v, l]) => (
                        <option key={v} value={v} disabled={v === "LEAD"}>{l}</option>
                      ))}
                    </select>
                    {tap.chat_phone && <p className="mt-1 text-xs text-[var(--muted-foreground)]">{tap.chat_phone}</p>}
                  </td>
                  <td className="px-5 py-3 text-right text-xs">
                    {tap.status !== "LEAD" && (
                      <button onClick={() => open(tap)} className="rounded-md px-2.5 py-1.5 font-semibold text-primary hover:bg-primary/10">Make lead</button>
                    )}
                    <button onClick={() => remove(tap)} className="rounded-md px-2.5 py-1.5 font-semibold text-red-600 hover:bg-red-50">Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {(active || adding) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={close}>
          <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold">{active ? "Make a lead from this chat" : "Add a WhatsApp chat"}</h3>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              {active
                ? `Tap at ${when(active.created_at)} · ${active.utm_term || "no keyword"} · ${active.city || "city unknown"}`
                : "For chats that have no tap in the list. Saved in Demo Requests and the Sheet."}
            </p>
            <div className="mt-4 grid gap-3">
              {!active && (
                <select className={input} aria-label="Where the chat came from" value={source} onChange={(e) => setSource(e.target.value)}>
                  {CHAT_SOURCES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              )}
              <input className={input} placeholder="Name (from the chat)" value={form.principalName} onChange={(e) => setForm({ ...form, principalName: e.target.value })} />
              <input className={input} placeholder="WhatsApp number, e.g. +91 98765 43210" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} />
              <select className={input} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
              <input className={input} placeholder="School" value={form.schoolName} onChange={(e) => setForm({ ...form, schoolName: e.target.value })} />
              <input className={input} placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              <textarea className={`${input} h-20 py-2`} placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="mt-5 flex gap-3">
              <button onClick={close} className="h-10 flex-1 rounded-full border border-[var(--border)] text-sm font-semibold">Cancel</button>
              <button onClick={makeLead} disabled={saving} className="h-10 flex-1 rounded-full bg-gradient-to-r from-primary to-accent text-sm font-semibold text-white disabled:opacity-70">
                {saving ? "Saving…" : "Make lead"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
