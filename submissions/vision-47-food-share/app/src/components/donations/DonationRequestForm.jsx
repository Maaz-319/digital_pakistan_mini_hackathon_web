import { useState } from "react";
import { Link } from "react-router-dom";
import { createDonationRequest } from "../../services/donationRequestService.js";

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20";

export default function DonationRequestForm({ donation }) {
  const [quantity, setQuantity] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await createDonationRequest({
        donationId: donation.id,
        requestedQuantity: quantity,
        availableQuantity: donation.available_quantity,
        message,
      });
      setQuantity("");
      setMessage("");
      setSuccess("Your request was sent to the donor.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="request-heading">
      <h2 className="text-xl font-semibold text-slate-900" id="request-heading">
        Request this food
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        The donor will review your request. Exact pickup details stay private until a request is accepted.
      </p>
      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800" role="status">
          {success} <Link className="font-semibold underline" to="/receiver/dashboard">View request status</Link>
        </p>
      )}
      <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-slate-800">
          Requested quantity ({donation.unit})
          <input
            className={inputClass}
            max={donation.available_quantity}
            min="0.01"
            onChange={(event) => setQuantity(event.target.value)}
            required
            step="0.01"
            type="number"
            value={quantity}
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">
            {donation.available_quantity} {donation.unit} currently remain. The database checks inventory when you submit.
          </span>
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Message to donor (optional)
          <textarea
            className={inputClass}
            maxLength={1000}
            onChange={(event) => setMessage(event.target.value)}
            rows={3}
            value={message}
          />
        </label>
        <button
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand-900 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={saving}
          type="submit"
        >
          {saving ? "Sending request…" : "Send request"}
        </button>
      </form>
    </section>
  );
}
