// Tiny fetch wrapper for the Express API.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function request(path, { method = 'GET', body, token, signal } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method, signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error(
      'Could not connect. Please try again shortly.'
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status}).`);
    err.status = res.status;
    // The password form can also return 401 for a wrong current password.
    if (token && res.status === 401 && (path.startsWith('/api/cards') || data.code === 'SESSION_INVALID')) {
      window.dispatchEvent(new CustomEvent('cardcraft:unauthorized', { detail: token }));
    }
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
  me: (token, signal) => request('/api/auth/me', { token, signal }),
  updateProfile: (token, payload) => request('/api/auth/profile', { method: 'PATCH', body: payload, token }),
  changePassword: (token, payload) => request('/api/auth/change-password', { method: 'POST', body: payload, token }),
  listCards: (token) => request('/api/cards', { token }),
  createCard: (token, card) => request('/api/cards', { method: 'POST', body: card, token }),
  updateCard: (token, id, card) => request(`/api/cards/${id}`, { method: 'PUT', body: card, token }),
  deleteCard: (token, id) => request(`/api/cards/${id}`, { method: 'DELETE', token }),
};
