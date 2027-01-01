const protectedViews = ['dashboard', 'studio', 'my-cards', 'profile'];

export function getRoute(hash, signedIn) {
  const route = hash.slice(1);
  const privatePage = protectedViews.includes(route);
  if (signedIn) {
    const view = privatePage || route === 'templates' ? route : 'dashboard';
    return { view, hash: '#' + view };
  }
  return { view: 'home', hash, requiresLogin: privatePage };
}

// A specific template or private link takes priority over the default dashboard.
export function afterLogin(hash, template) {
  if (template) return '#studio';
  return getRoute(hash, false).requiresLogin ? hash : '#dashboard';
}

// Treat the stored token only as a candidate. The API provides the identity.
export function storedToken(value) {
  try {
    const saved = JSON.parse(value);
    return !saved?.user?.guest && typeof saved?.token === 'string' && saved.token.trim()
      ? saved.token : null;
  } catch {
    return null;
  }
}

// Used only to end an already authenticated session, never to grant access.
export function expiryTime(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload));
    if (Number.isFinite(exp)) return exp * 1000;
  } catch { /* A non-JWT session is still subject to API validation. */ }
  return null;
}
