export const PICKUP_URGENCY_WINDOW_MS = 3 * 60 * 60 * 1000;

export function getPickupUrgency(pickupDeadline, now = Date.now()) {
  const deadline = new Date(pickupDeadline).getTime();
  const remainingMs = deadline - now;

  if (!Number.isFinite(deadline) || remainingMs <= 0) {
    return {
      expired: true,
      approaching: false,
      remainingMs: 0,
      label: "Pickup deadline passed",
    };
  }

  const totalMinutes = Math.ceil(remainingMs / 60_000);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  const parts = [];

  if (days) {
    parts.push(`${days}d`);
  }
  if (hours || days) {
    parts.push(`${hours}h`);
  }
  if (!days) {
    parts.push(`${minutes}m`);
  }

  return {
    expired: false,
    approaching: remainingMs <= PICKUP_URGENCY_WINDOW_MS,
    remainingMs,
    label: parts.join(" "),
  };
}

export function isDonationEligibleAt(donation, now = Date.now()) {
  return (
    Number.isFinite(new Date(donation.pickup_deadline).getTime()) &&
    new Date(donation.pickup_deadline).getTime() > now &&
    Number.isFinite(new Date(donation.expires_at).getTime()) &&
    new Date(donation.expires_at).getTime() > now &&
    Number(donation.available_quantity) > 0
  );
}

export function sortDonationsByUrgency(donations) {
  return [...donations].sort((left, right) => {
    const deadlineDifference =
      new Date(left.pickup_deadline).getTime() -
      new Date(right.pickup_deadline).getTime();
    if (deadlineDifference !== 0) {
      return deadlineDifference;
    }
    return (
      new Date(left.expires_at).getTime() -
      new Date(right.expires_at).getTime()
    );
  });
}
