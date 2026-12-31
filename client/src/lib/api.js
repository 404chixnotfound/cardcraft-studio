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
      'Could not reach the server. Start it with `npm run dev` in the server/ folder, or continue as Guest.'
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status}).`);
  return data;
}

export const api = {
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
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
