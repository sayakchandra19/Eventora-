import api from "../utils/axios";

export function normalizeEvent(raw) {
  if (!raw || typeof raw !== "object") return null;
  const totalSeats = Number(raw.totalSeats ?? 0);
  const availableSeats = Number(raw.availableSeats ?? raw.totalSeats ?? 0);
  return {
    ...raw,
    id: raw._id || raw.id,
    category: raw.catagory || raw.category || "General",
    price: Number(raw.price ?? raw.ticketPrice ?? 0),
    image: raw.image || raw.imageUrl || "",
    venue: raw.venue || "",
    location: raw.location || "TBA",
    totalSeats: Number.isFinite(totalSeats) ? totalSeats : 0,
    availableSeats: Number.isFinite(availableSeats) ? availableSeats : 0,
  };
}

export async function getEvents(params = {}) {
  const { data } = await api.get("/events", { params });
  const list = Array.isArray(data) ? data : data?.events || [];
  return list.map(normalizeEvent).filter(Boolean);
}

export async function getEventById(id) {
  const { data } = await api.get(`/events/${id}`);
  return normalizeEvent(data?.event || data);
}

export async function createEvent(payload) {
  const { data } = await api.post("/events", payload);
  return {
    message: data?.message || "Event created successfully",
    event: normalizeEvent(data?.event || data),
  };
}

export async function updateEvent(id, payload) {
  const { data } = await api.put(`/events/${id}`, payload);
  return {
    message: data?.message || "Event updated successfully",
    event: normalizeEvent(data?.event || data),
  };
}

export async function deleteEvent(id) {
  const { data } = await api.delete(`/events/${id}`);
  return data;
}
