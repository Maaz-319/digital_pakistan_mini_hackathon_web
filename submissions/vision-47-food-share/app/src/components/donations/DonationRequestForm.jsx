import { useState } from "react";
import { Link } from "react-router-dom";
import { createDonationRequest } from "../../services/donationRequestService.js";

const inputClass =
  "mt-2 w-full rounded-xl border border-ink/20 bg-white px-3 py-2.5 text-sm text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-butter";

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
    <section
      aria-labelledby="request-heading"
      className="rounded-[2rem] border border-ink/10 bg-peach p-6 shadow-sm"
    >
      <h2
        className="font-display text-2xl font-extrabold text-ink"
        id="request-heading"
      >
        Request this food
      </h2>
      <p className="mt-2 text-sm leading-6 text-ink/80">
        The donor will review your request. Exact pickup details stay private
        until a request is accepted.
      </p>
      {error && (
        <p
          className="mt-4 rounded-2xl border border-tomato bg-ivory p-3 text-sm font-medium text-ink"
          role="alert"
        >
          {error}
        </p>
      )}
      {success && (
        <p
          className="mt-4 rounded-2xl border border-ink/20 bg-lime p-3 text-sm font-medium text-ink"
          role="status"
        >
          {success}{" "}
          <Link className="font-bold underline" to="/receiver/dashboard">
            View request status
          </Link>
        </p>
      )}
      <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
        <label className="block text-sm font-semibold text-ink">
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
          <span className="mt-1 block text-xs font-normal text-ink/75">
            {donation.available_quantity} {donation.unit} currently remain. The
            database checks inventory when you submit.
          </span>
        </label>
        <label className="block text-sm font-semibold text-ink">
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
          className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-ink px-5 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato disabled:cursor-not-allowed disabled:opacity-60"
          disabled={saving}
          type="submit"
        >
          {saving ? "Sending request…" : "Send request"}
        </button>
      </form>
    </section>
  );
}
