import api from "../utils/axios";

export async function getAllBookings() {
  const { data } = await api.get("/bookings");
  return Array.isArray(data?.bookings) ? data.bookings : Array.isArray(data) ? data : [];
}

export async function sendBookingOtp() {
  const { data } = await api.post("/bookings/send-otp");
  return data;
}

export async function createBooking({ eventId, otp, seats = 1 }) {
  const { data } = await api.post("/bookings", { eventId, otp, seats });
  return data;
}

export async function getMyBookings() {
  const { data } = await api.get("/bookings/my");
  return Array.isArray(data?.bookings) ? data.bookings : Array.isArray(data) ? data : [];
}

export async function confirmBooking(id, paymentStatus) {
  const { data } = await api.put(`/bookings/${id}/confirm`, { paymentStatus });
  return data;
}

export async function cancelBooking(id) {
  const { data } = await api.delete(`/bookings/${id}`);
  return data;
}
