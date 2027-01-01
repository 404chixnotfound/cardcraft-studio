// Tiny fetch wrapper for the Express API.
// Guest Mode never touches this file — guest cards live in localStorage.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function request(path, { method = 'GET', body, token } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error(
      'Could not connect. Try again shortly or continue as a guest.'
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status}).`);
    err.needsVerification = Boolean(data.needsVerification);
    err.email = data.email;
    throw err;
  }
  return data;
}

export const api = {
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  verifyOtp: (payload) => request('/api/auth/verify-otp', { method: 'POST', body: payload }),
  resendOtp: (payload) => request('/api/auth/resend-otp', { method: 'POST', body: payload }),
  google: (credential) => request('/api/auth/google', { method: 'POST', body: { credential } }),
  me: (token) => request('/api/auth/me', { token }),
  updateProfile: (token, payload) => request('/api/auth/profile', { method: 'PATCH', body: payload, token }),
  changePassword: (token, payload) => request('/api/auth/change-password', { method: 'POST', body: payload, token }),
  listCards: (token) => request('/api/cards', { token }),
  createCard: (token, card) => request('/api/cards', { method: 'POST', body: card, token }),
  updateCard: (token, id, card) => request(`/api/cards/${id}`, { method: 'PUT', body: card, token }),
  deleteCard: (token, id) => request(`/api/cards/${id}`, { method: 'DELETE', token }),
};

// ---- Guest-mode persistence (localStorage) ----
const GUEST_KEY = 'cardcraft.guestCards.v1';

export function loadGuestCards() {
  try {
    return JSON.parse(localStorage.getItem(GUEST_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveGuestCards(cards) {
  localStorage.setItem(GUEST_KEY, JSON.stringify(cards));
}
