import api from "../utils/axios";

export async function registerUser({ name, email, password }) {
  const { data } = await api.post("/auth/register", { name, email, password });
  return data;
}

export async function loginUser({ email, password }) {
  const { data } = await api.post("/auth/login", { email, password });
  return data;
}

export async function verifyOtp({ email, otp }) {
  const { data } = await api.post("/auth/verify-otp", { email, otp });
  return data;
}

export async function resendOtp({ email }) {
  const { data } = await api.post("/auth/resend-otp", { email });
  return data;
}

export async function forgotPassword({ email }) {
  const { data } = await api.post("/auth/forgot-password", { email });
  return data;
}

export async function resetPassword({ email, otp, password }) {
  const { data } = await api.post("/auth/reset-password", {
    email,
    otp,
    password,
  });
  return data;
}

export async function verifyToken() {
  const { data } = await api.get("/auth/verify-token");
  return data;
}
