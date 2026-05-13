const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

module.exports = {
  PORT: toInt(process.env.PORT, 3000),
  REDIS_URL: process.env.REDIS_URL || "redis://localhost:6379",
  CORS_ORIGIN: process.env.CORS_ORIGIN || "http://localhost:5173",
  SESSION_TTL_SECONDS: toInt(process.env.SESSION_TTL_SECONDS, 21600),
  ROOM_EMPTY_EXPIRATION_SECONDS: toInt(process.env.ROOM_EMPTY_EXPIRATION_SECONDS, 300),
  ROOM_INACTIVE_EXPIRATION_SECONDS: toInt(process.env.ROOM_INACTIVE_EXPIRATION_SECONDS, 1800),
  MESSAGE_HISTORY_SECONDS: toInt(process.env.MESSAGE_HISTORY_SECONDS, 1800),
  MAX_MESSAGE_LENGTH: 1000,
  MIN_MESSAGE_LENGTH: 1,
  DEFAULT_MAX_USERS: 10,
  MAX_MAX_USERS: 10
};
