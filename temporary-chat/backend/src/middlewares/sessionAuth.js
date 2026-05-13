const { AppError } = require("../utils/errors");
const sessionsService = require("../services/sessions.service");
const { normalizeRouteSlug } = require("../utils/validators");

function extractBearerToken(headerValue) {
  if (!headerValue || typeof headerValue !== "string") {
    return "";
  }
  const [scheme, token] = headerValue.split(" ");
  if (scheme !== "Bearer" || !token) {
    return "";
  }
  return token;
}

async function sessionAuth(req, _res, next) {
  try {
    const sessionId = extractBearerToken(req.headers.authorization);
    if (!sessionId) {
      throw new AppError(401, "Missing session token", "INVALID_SESSION");
    }

    const roomSlug = req.params.slug ? normalizeRouteSlug(req.params.slug) : null;
    const session = await sessionsService.assertValidSession(sessionId, roomSlug);
    req.session = session;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = sessionAuth;
