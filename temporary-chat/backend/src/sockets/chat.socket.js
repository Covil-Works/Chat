const { AppError } = require("../utils/errors");
const { normalizeRouteSlug, validateMessageContent } = require("../utils/validators");
const roomsService = require("../services/rooms.service");
const sessionsService = require("../services/sessions.service");
const messagesService = require("../services/messages.service");

async function getOnlineUsers(roomSlug) {
  const onlineSessionIds = await roomsService.getOnlineSessionIds(roomSlug);
  const sessions = await sessionsService.getSessionsByIds(onlineSessionIds);
  return sessions
    .map((session) => ({
      sessionId: session.sessionId,
      displayName: session.displayName
    }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

function emitSocketError(socket, error) {
  const payload = {
    code: error.code || "SOCKET_ERROR",
    message: error.message || "Unexpected socket error"
  };
  socket.emit("error", payload);
  return payload;
}

function configureChatSocket(io) {
  io.on("connection", (socket) => {
    socket.on("join_room", async (payload = {}, callback) => {
      try {
        const roomSlug = normalizeRouteSlug(payload.roomSlug);
        const sessionId = payload.sessionId;

        const room = await roomsService.assertRoomExists(roomSlug);
        const session = await sessionsService.assertValidSession(sessionId, roomSlug);

        const onlineSessionIds = await roomsService.getOnlineSessionIds(roomSlug);
        const isAlreadyOnline = onlineSessionIds.includes(sessionId);
        if (!isAlreadyOnline && onlineSessionIds.length >= room.maxUsers) {
          throw new AppError(409, "This room reached the user limit", "ROOM_FULL");
        }

        const roomChannel = roomsService.roomSocketChannel(roomSlug);
        socket.join(roomChannel);
        socket.data.roomSlug = roomSlug;
        socket.data.sessionId = sessionId;

        await roomsService.addOnlineSession(roomSlug, sessionId);
        await roomsService.clearRoomEmptySince(roomSlug);
        await sessionsService.touchSession(sessionId);

        const messages = await messagesService.getRecentMessages(roomSlug);
        const onlineUsers = await getOnlineUsers(roomSlug);

        socket.emit("room_joined", {
          roomSlug,
          sessionId,
          displayName: session.displayName,
          messages,
          onlineUsers
        });

        io.to(roomChannel).emit("online_users_updated", { onlineUsers });
        io.to(roomChannel).emit("user_joined", {
          sessionId,
          displayName: session.displayName
        });

        if (typeof callback === "function") {
          callback({ ok: true });
        }
      } catch (error) {
        const payloadError = emitSocketError(socket, error);
        if (typeof callback === "function") {
          callback({ ok: false, error: payloadError });
        }
      }
    });

    socket.on("send_message", async (payload = {}, callback) => {
      try {
        const roomSlug = normalizeRouteSlug(payload.roomSlug || socket.data.roomSlug);
        const sessionId = payload.sessionId || socket.data.sessionId;
        const content = validateMessageContent(payload.content);

        const session = await sessionsService.assertValidSession(sessionId, roomSlug);
        const roomChannel = roomsService.roomSocketChannel(roomSlug);

        const message = await messagesService.addMessage({
          roomSlug,
          senderSessionId: sessionId,
          senderName: session.displayName,
          content
        });

        await sessionsService.touchSession(sessionId);
        io.to(roomChannel).emit("new_message", message);

        if (typeof callback === "function") {
          callback({ ok: true, message });
        }
      } catch (error) {
        const payloadError = emitSocketError(socket, error);
        if (typeof callback === "function") {
          callback({ ok: false, error: payloadError });
        }
      }
    });

    socket.on("leave_room", async (payload = {}, callback) => {
      try {
        const roomSlug = normalizeRouteSlug(payload.roomSlug || socket.data.roomSlug || "");
        const sessionId = payload.sessionId || socket.data.sessionId;

        if (!sessionId) {
          throw new AppError(400, "Session is required to leave room", "INVALID_SESSION");
        }

        const session = await sessionsService.assertValidSession(sessionId, roomSlug);
        const roomChannel = roomsService.roomSocketChannel(roomSlug);

        await roomsService.removeOnlineSession(roomSlug, sessionId);
        socket.leave(roomChannel);

        const onlineUsers = await getOnlineUsers(roomSlug);
        io.to(roomChannel).emit("user_left", {
          sessionId,
          displayName: session.displayName
        });
        io.to(roomChannel).emit("online_users_updated", { onlineUsers });

        socket.data.roomSlug = null;
        socket.data.sessionId = null;

        if (onlineUsers.length === 0) {
          await roomsService.setRoomEmptySince(roomSlug, new Date().toISOString());
        }

        if (typeof callback === "function") {
          callback({ ok: true });
        }
      } catch (error) {
        const payloadError = emitSocketError(socket, error);
        if (typeof callback === "function") {
          callback({ ok: false, error: payloadError });
        }
      }
    });

    socket.on("disconnect", async () => {
      const roomSlug = socket.data.roomSlug;
      const sessionId = socket.data.sessionId;
      if (!roomSlug || !sessionId) {
        return;
      }

      try {
        await roomsService.removeOnlineSession(roomSlug, sessionId);
        const roomChannel = roomsService.roomSocketChannel(roomSlug);
        const onlineUsers = await getOnlineUsers(roomSlug);
        io.to(roomChannel).emit("online_users_updated", { onlineUsers });

        if (onlineUsers.length === 0) {
          await roomsService.setRoomEmptySince(roomSlug, new Date().toISOString());
        }
      } catch (error) {
        console.error("[socket] disconnect cleanup failed:", error.message);
      }
    });
  });
}

module.exports = {
  configureChatSocket
};
