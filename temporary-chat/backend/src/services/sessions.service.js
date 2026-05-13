const { v4: uuid } = require("uuid");
const env = require("../config/env");
const { getRedis } = require("../config/redis");
const { AppError } = require("../utils/errors");
const { validateDisplayName } = require("../utils/validators");
const roomsService = require("./rooms.service");

const sessionKey = (sessionId) => `session:${sessionId}`;

async function createSession({ roomSlug, displayName }) {
  const redis = getRedis();
  const normalizedDisplayName = validateDisplayName(displayName);
  const sessionId = uuid();
  const now = new Date().toISOString();

  const session = {
    sessionId,
    roomSlug,
    displayName: normalizedDisplayName,
    joinedAt: now,
    lastSeen: now
  };

  await redis.set(sessionKey(sessionId), JSON.stringify(session), {
    EX: env.SESSION_TTL_SECONDS
  });

  await roomsService.addSessionReference(roomSlug, sessionId);

  return session;
}

async function getSession(sessionId) {
  const redis = getRedis();
  const raw = await redis.get(sessionKey(sessionId));
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

async function touchSession(sessionId) {
  const redis = getRedis();
  const session = await getSession(sessionId);
  if (!session) {
    return null;
  }

  const updated = {
    ...session,
    lastSeen: new Date().toISOString()
  };

  await redis.set(sessionKey(sessionId), JSON.stringify(updated), {
    EX: env.SESSION_TTL_SECONDS
  });

  return updated;
}

async function assertValidSession(sessionId, roomSlug) {
  if (!sessionId || typeof sessionId !== "string") {
    throw new AppError(401, "Session is required", "INVALID_SESSION");
  }
  const session = await getSession(sessionId);
  if (!session) {
    throw new AppError(401, "Session not found or expired", "INVALID_SESSION");
  }
  if (roomSlug && session.roomSlug !== roomSlug) {
    throw new AppError(403, "Session does not belong to this room", "INVALID_SESSION_ROOM");
  }
  return session;
}

async function deleteSession(sessionId) {
  const redis = getRedis();
  const session = await getSession(sessionId);
  if (session?.roomSlug) {
    await roomsService.removeSessionReference(session.roomSlug, sessionId);
    await roomsService.removeOnlineSession(session.roomSlug, sessionId);
  }
  await redis.del(sessionKey(sessionId));
}

async function getSessionsByIds(sessionIds) {
  if (!Array.isArray(sessionIds) || sessionIds.length === 0) {
    return [];
  }

  const sessions = await Promise.all(sessionIds.map((id) => getSession(id)));
  return sessions.filter(Boolean);
}

module.exports = {
  createSession,
  getSession,
  touchSession,
  assertValidSession,
  deleteSession,
  getSessionsByIds
};
