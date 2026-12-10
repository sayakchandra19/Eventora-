export function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "Price unavailable";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateValue) {
  if (!dateValue) return "Date TBA";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "Date TBA";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export function formatDateTime(dateValue, explicitTime) {
  if (!dateValue) return "Date TBA";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "Date TBA";
  const datePart = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
  if (explicitTime) {
    return `${datePart} at ${explicitTime}`;
  }
  const timePart = new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
  return `${datePart}, ${timePart}`;
}

export function toDateInputValue(dateValue) {
  if (!dateValue) return "";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 16);
}
