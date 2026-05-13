const env = require("../config/env");
const { AppError } = require("./errors");
const { normalizeRoomSlug } = require("./slugify");

const ROOM_SLUG_REGEX = /^[a-z0-9-]+$/;
const RESERVED_SLUGS = new Set([
  "api",
  "admin",
  "login",
  "register",
  "socketio",
  "socket-io",
  "assets",
  "static",
  "uploads",
  "health"
]);

function normalizeAndValidateSlug(input, fieldName = "slug") {
  const normalized = normalizeRoomSlug(input);

  if (!normalized) {
    throw new AppError(400, `${fieldName} is required`, "VALIDATION_ERROR");
  }
  if (normalized.length < 3 || normalized.length > 20) {
    throw new AppError(400, "Room slug must have 3 to 20 characters", "VALIDATION_ERROR");
  }
  if (!ROOM_SLUG_REGEX.test(normalized)) {
    throw new AppError(400, "Room slug must contain only letters, numbers and hyphens", "VALIDATION_ERROR");
  }
  if (RESERVED_SLUGS.has(normalized)) {
    throw new AppError(400, "Room slug is reserved and cannot be used", "VALIDATION_ERROR");
  }

  return normalized;
}

function normalizeRouteSlug(input) {
  const normalized = normalizeRoomSlug(input);
  if (!normalized) {
    throw new AppError(400, "Invalid room slug", "VALIDATION_ERROR");
  }
  return normalized;
}

function validateOptionalPassword(password) {
  if (password == null || password === "") {
    return "";
  }
  if (typeof password !== "string") {
    throw new AppError(400, "Password must be a string", "VALIDATION_ERROR");
  }
  if (password.length < 3 || password.length > 100) {
    throw new AppError(400, "Password must have 3 to 100 characters", "VALIDATION_ERROR");
  }
  return password;
}

function validateMaxUsers(maxUsers) {
  if (maxUsers == null || maxUsers === "") {
    return env.DEFAULT_MAX_USERS;
  }
  const parsed = Number.parseInt(maxUsers, 10);
  if (Number.isNaN(parsed)) {
    throw new AppError(400, "maxUsers must be a number", "VALIDATION_ERROR");
  }
  if (parsed < 1 || parsed > env.MAX_MAX_USERS) {
    throw new AppError(
      400,
      `maxUsers must be between 1 and ${env.MAX_MAX_USERS}`,
      "VALIDATION_ERROR"
    );
  }
  return parsed;
}

function validateDisplayName(displayName) {
  if (typeof displayName !== "string") {
    throw new AppError(400, "displayName is required", "VALIDATION_ERROR");
  }
  const normalized = displayName.trim();
  if (normalized.length < 1 || normalized.length > 40) {
    throw new AppError(400, "displayName must have 1 to 40 characters", "VALIDATION_ERROR");
  }
  return normalized;
}

function validateMessageContent(content) {
  if (typeof content !== "string") {
    throw new AppError(400, "Message content must be text", "VALIDATION_ERROR");
  }
  const trimmed = content.trim();
  if (trimmed.length < env.MIN_MESSAGE_LENGTH || trimmed.length > env.MAX_MESSAGE_LENGTH) {
    throw new AppError(
      400,
      `Message must have ${env.MIN_MESSAGE_LENGTH} to ${env.MAX_MESSAGE_LENGTH} characters`,
      "VALIDATION_ERROR"
    );
  }
  return trimmed;
}

module.exports = {
  normalizeAndValidateSlug,
  normalizeRouteSlug,
  validateOptionalPassword,
  validateMaxUsers,
  validateDisplayName,
  validateMessageContent
};
