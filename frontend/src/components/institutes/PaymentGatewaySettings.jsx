"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";

export default function PaymentGatewaySettings() {
  const [gateway, setGateway] = useState(null);
  const [keyId, setKeyId] = useState("");
  const [keySecret, setKeySecret] = useState("");
  const [isTestMode, setIsTestMode] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/institute/payment-gateway").then(({ data }) => {
      if (!active) return;
      setGateway(data.data);
      setKeyId(data.data?.keyId || "");
      setIsTestMode(data.data?.isTestMode ?? true);
    }).catch((error) => {
      if (active) setMessage(error.response?.data?.message || "Unable to load payment gateway.");
    });
    return () => { active = false; };
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const payload = { keyId: keyId.trim(), isTestMode };
      if (keySecret.trim()) payload.keySecret = keySecret.trim();
      const { data } = await api.put("/institute/payment-gateway", payload);
      setGateway(data.data);
      setKeySecret("");
      setMessage("Razorpay settings saved. Activate the gateway to collect fees.");
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to save Razorpay settings.");
    } finally { setBusy(false); }
  };

  const toggle = async () => {
    setBusy(true);
    setMessage("");
    try {
      const { data } = await api.patch("/institute/payment-gateway/status", { isActive: !gateway.isActive });
      setGateway(data.data);
      setMessage(data.message);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to update gateway status.");
    } finally { setBusy(false); }
  };

  return (
    <section className="mt-6 border-t border-gray-100 pt-6">
      <h3 className="font-semibold text-gray-900">Razorpay for Student Fees</h3>
      <p className="mt-1 text-sm text-gray-500">Connect your institute Razorpay account to collect student fees online. Subscription payments use the platform account.</p>
      {message && <p role="status" className="mt-3 text-sm text-blue-700">{message}</p>}
      <form onSubmit={save} className="mt-4 space-y-4">
        <label className="block text-sm text-gray-700">Mode
          <select className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2" value={isTestMode ? "test" : "live"} onChange={(e) => setIsTestMode(e.target.value === "test")}>
            <option value="test">Test</option><option value="live">Live</option>
          </select>
        </label>
        <label className="block text-sm text-gray-700">Razorpay Key ID
          <input required autoComplete="off" className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2" value={keyId} onChange={(e) => setKeyId(e.target.value)} />
        </label>
        <label className="block text-sm text-gray-700">Key Secret {gateway?.hasSecret ? "(leave blank to keep current secret)" : "*"}
          <input type="password" autoComplete="new-password" required={!gateway?.hasSecret} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2" value={keySecret} onChange={(e) => setKeySecret(e.target.value)} />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Save Razorpay Settings</button>
          {gateway && <button type="button" disabled={busy} onClick={toggle} className="rounded-lg border border-gray-300 px-4 py-2 text-sm disabled:opacity-50">{gateway.isActive ? "Deactivate" : "Activate"}</button>}
          <span className="text-sm text-gray-600">{gateway?.isActive ? "Active" : "Inactive"}</span>
        </div>
      </form>
    </section>
  );
}
