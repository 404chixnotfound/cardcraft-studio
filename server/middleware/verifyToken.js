const jwt = require('jsonwebtoken');

/**
 * Guards protected routes. Expects:
 *   Authorization: Bearer <token>
 * On success, req.userId holds the authenticated user's id.
 */
function verifyToken(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ code: 'SESSION_INVALID', message: 'Please log in to continue.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.sub;
    return next();
  } catch {
    return res.status(401).json({ code: 'SESSION_INVALID', message: 'Your session has expired. Please log in again.' });
  }
}

module.exports = verifyToken;
