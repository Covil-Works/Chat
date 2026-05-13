const { AppError } = require("../utils/errors");
const { normalizeRouteSlug, validateDisplayName } = require("../utils/validators");
const roomsService = require("../services/rooms.service");
const sessionsService = require("../services/sessions.service");
const messagesService = require("../services/messages.service");

async function createRoom(req, res, next) {
  try {
    const { slug, password, maxUsers } = req.body || {};

    const room = await roomsService.createRoom({
      slugInput: slug,
      password,
      maxUsers
    });

    res.status(201).json({
      slug: room.slug,
      url: `/${room.slug}`,
      requiresPassword: room.requiresPassword,
      maxUsers: room.maxUsers
    });
  } catch (error) {
    next(error);
  }
}

async function getRoomStatus(req, res, next) {
  try {
    const slug = normalizeRouteSlug(req.params.slug);
    const status = await roomsService.getRoomStatus(slug);
    res.json(status);
  } catch (error) {
    if (error.code === "VALIDATION_ERROR") {
      return res.json({ exists: false });
    }
    next(error);
  }
}

async function joinRoom(req, res, next) {
  try {
    const slug = normalizeRouteSlug(req.params.slug);
    const { displayName, password } = req.body || {};
    const normalizedName = validateDisplayName(displayName);

    const room = await roomsService.validateRoomJoin({
      slugInput: slug,
      password
    });

    const session = await sessionsService.createSession({
      roomSlug: room.slug,
      displayName: normalizedName
    });

    res.json({
      sessionId: session.sessionId,
      roomSlug: session.roomSlug,
      displayName: session.displayName
    });
  } catch (error) {
    next(error);
  }
}

async function getRecentMessages(req, res, next) {
  try {
    const slug = normalizeRouteSlug(req.params.slug);
    if (!req.session || req.session.roomSlug !== slug) {
      throw new AppError(403, "Session does not belong to this room", "INVALID_SESSION_ROOM");
    }

    await roomsService.assertRoomExists(slug);
    await sessionsService.touchSession(req.session.sessionId);
    const messages = await messagesService.getRecentMessages(slug);

    res.json({ messages });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createRoom,
  getRoomStatus,
  joinRoom,
  getRecentMessages
};
