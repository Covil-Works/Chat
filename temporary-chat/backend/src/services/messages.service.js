const { v4: uuid } = require("uuid");
const env = require("../config/env");
const { getRedis } = require("../config/redis");
const { validateMessageContent } = require("../utils/validators");
const roomsService = require("./rooms.service");

function parseMessage(raw) {
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

async function addMessage({ roomSlug, senderSessionId, senderName, content }) {
  const redis = getRedis();
  const normalizedContent = validateMessageContent(content);
  const nowTimestamp = Date.now();

  const message = {
    id: uuid(),
    roomSlug,
    senderSessionId,
    senderName,
    type: "text",
    content: normalizedContent,
    createdAt: new Date(nowTimestamp).toISOString()
  };

  const messagesKey = roomsService.keys.messages(roomSlug);

  await redis.zAdd(messagesKey, [{ score: nowTimestamp, value: JSON.stringify(message) }]);
  await trimOldMessages(roomSlug);
  await roomsService.touchRoomMessageActivity(roomSlug);

  return message;
}

async function trimOldMessages(roomSlug) {
  const redis = getRedis();
  const cutoff = Date.now() - env.MESSAGE_HISTORY_SECONDS * 1000;
  await redis.zRemRangeByScore(roomsService.keys.messages(roomSlug), "-inf", cutoff);
}

async function getRecentMessages(roomSlug) {
  const redis = getRedis();
  const now = Date.now();
  const from = now - env.MESSAGE_HISTORY_SECONDS * 1000;
  await trimOldMessages(roomSlug);

  const rawMessages = await redis.zRangeByScore(roomsService.keys.messages(roomSlug), from, now);
  return rawMessages.map(parseMessage).filter(Boolean);
}

module.exports = {
  addMessage,
  getRecentMessages,
  trimOldMessages
};
