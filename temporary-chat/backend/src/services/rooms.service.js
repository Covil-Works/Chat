const bcrypt = require("bcrypt");
const { getRedis } = require("../config/redis");
const { AppError } = require("../utils/errors");
const {
  normalizeAndValidateSlug,
  normalizeRouteSlug,
  validateOptionalPassword,
  validateMaxUsers
} = require("../utils/validators");

const ACTIVE_ROOMS_KEY = "rooms:active";

const keys = {
  room: (slug) => `room:${slug}`,
  online: (slug) => `room:${slug}:online`,
  sessions: (slug) => `room:${slug}:sessions`,
  messages: (slug) => `room:${slug}:messages`
};

function mapRoom(rawRoom) {
  if (!rawRoom || Object.keys(rawRoom).length === 0) {
    return null;
  }

  return {
    slug: rawRoom.slug,
    maxUsers: Number.parseInt(rawRoom.maxUsers, 10),
    requiresPassword: rawRoom.requiresPassword === "1",
    passwordHash: rawRoom.passwordHash || "",
    createdAt: rawRoom.createdAt,
    lastMessageAt: rawRoom.lastMessageAt,
    emptySince: rawRoom.emptySince || null
  };
}

async function createRoom({ slugInput, password, maxUsers }) {
  const redis = getRedis();
  const slug = normalizeAndValidateSlug(slugInput, "slug");
  const normalizedPassword = validateOptionalPassword(password);
  const normalizedMaxUsers = validateMaxUsers(maxUsers);

  const exists = await redis.exists(keys.room(slug));
  if (exists) {
    throw new AppError(409, "Room already exists", "ROOM_ALREADY_EXISTS");
  }

  const now = new Date().toISOString();
  const roomPayload = {
    slug,
    maxUsers: String(normalizedMaxUsers),
    requiresPassword: normalizedPassword ? "1" : "0",
    passwordHash: normalizedPassword ? await bcrypt.hash(normalizedPassword, 10) : "",
    createdAt: now,
    lastMessageAt: now
  };

  await redis.hSet(keys.room(slug), roomPayload);
  await redis.sAdd(ACTIVE_ROOMS_KEY, slug);

  return mapRoom(roomPayload);
}

async function getRoomBySlug(slugInput) {
  const redis = getRedis();
  const slug = normalizeRouteSlug(slugInput);
  const room = await redis.hGetAll(keys.room(slug));
  return mapRoom(room);
}

async function assertRoomExists(slugInput) {
  const room = await getRoomBySlug(slugInput);
  if (!room) {
    throw new AppError(404, "Room does not exist", "ROOM_NOT_FOUND");
  }
  return room;
}

async function getRoomStatus(slugInput) {
  const redis = getRedis();
  const slug = normalizeRouteSlug(slugInput);
  const room = await getRoomBySlug(slug);
  if (!room) {
    return { exists: false };
  }

  const onlineCount = await redis.sCard(keys.online(slug));
  return {
    exists: true,
    slug: room.slug,
    requiresPassword: room.requiresPassword,
    onlineCount,
    maxUsers: room.maxUsers
  };
}

async function validateRoomJoin({ slugInput, password }) {
  const room = await assertRoomExists(slugInput);
  const redis = getRedis();

  if (room.requiresPassword) {
    const incomingPassword = typeof password === "string" ? password : "";
    const isValid = await bcrypt.compare(incomingPassword, room.passwordHash);
    if (!isValid) {
      throw new AppError(401, "Invalid room password", "INVALID_PASSWORD");
    }
  }

  const onlineCount = await redis.sCard(keys.online(room.slug));
  if (onlineCount >= room.maxUsers) {
    throw new AppError(409, "This room reached the user limit", "ROOM_FULL");
  }

  return room;
}

async function listActiveRooms() {
  const redis = getRedis();
  return redis.sMembers(ACTIVE_ROOMS_KEY);
}

async function addSessionReference(roomSlug, sessionId) {
  const redis = getRedis();
  return redis.sAdd(keys.sessions(roomSlug), sessionId);
}

async function removeSessionReference(roomSlug, sessionId) {
  const redis = getRedis();
  return redis.sRem(keys.sessions(roomSlug), sessionId);
}

async function addOnlineSession(roomSlug, sessionId) {
  const redis = getRedis();
  return redis.sAdd(keys.online(roomSlug), sessionId);
}

async function removeOnlineSession(roomSlug, sessionId) {
  const redis = getRedis();
  return redis.sRem(keys.online(roomSlug), sessionId);
}

async function getOnlineSessionIds(roomSlug) {
  const redis = getRedis();
  return redis.sMembers(keys.online(roomSlug));
}

async function getOnlineCount(roomSlug) {
  const redis = getRedis();
  return redis.sCard(keys.online(roomSlug));
}

async function touchRoomMessageActivity(roomSlug) {
  const redis = getRedis();
  await redis.hSet(keys.room(roomSlug), { lastMessageAt: new Date().toISOString() });
}

async function setRoomEmptySince(roomSlug, isoDate) {
  const redis = getRedis();
  await redis.hSet(keys.room(roomSlug), { emptySince: isoDate });
}

async function clearRoomEmptySince(roomSlug) {
  const redis = getRedis();
  await redis.hDel(keys.room(roomSlug), "emptySince");
}

async function deleteRoom(slugInput) {
  const redis = getRedis();
  const slug = normalizeRouteSlug(slugInput);
  const sessionIds = await redis.sMembers(keys.sessions(slug));

  if (sessionIds.length > 0) {
    const sessionKeys = sessionIds.map((sessionId) => `session:${sessionId}`);
    await redis.del(sessionKeys);
  }

  await redis.sRem(ACTIVE_ROOMS_KEY, slug);
  await redis.del(keys.room(slug));
  await redis.del(keys.online(slug));
  await redis.del(keys.sessions(slug));
  await redis.del(keys.messages(slug));
}

function roomSocketChannel(slug) {
  return `chat-room:${slug}`;
}

module.exports = {
  keys,
  createRoom,
  getRoomBySlug,
  getRoomStatus,
  validateRoomJoin,
  assertRoomExists,
  listActiveRooms,
  addSessionReference,
  removeSessionReference,
  addOnlineSession,
  removeOnlineSession,
  getOnlineSessionIds,
  getOnlineCount,
  touchRoomMessageActivity,
  setRoomEmptySince,
  clearRoomEmptySince,
  deleteRoom,
  roomSocketChannel
};
