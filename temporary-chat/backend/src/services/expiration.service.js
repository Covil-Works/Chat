const env = require("../config/env");
const roomsService = require("./rooms.service");

const CHECK_INTERVAL_MS = 15000;

let intervalHandle = null;
let running = false;

async function emitAndExpireRoom(io, slug, reason) {
  const roomChannel = roomsService.roomSocketChannel(slug);

  io.to(roomChannel).emit("room_expired", {
    roomSlug: slug,
    reason
  });

  io.in(roomChannel).socketsLeave(roomChannel);
  await roomsService.deleteRoom(slug);
}

async function evaluateRoom(io, slug) {
  const room = await roomsService.getRoomBySlug(slug);
  if (!room) {
    await roomsService.deleteRoom(slug);
    return;
  }

  const now = Date.now();
  const onlineCount = await roomsService.getOnlineCount(slug);

  if (onlineCount === 0) {
    if (!room.emptySince) {
      await roomsService.setRoomEmptySince(slug, new Date().toISOString());
      return;
    }

    const emptySinceMs = new Date(room.emptySince).getTime();
    const isExpiredByEmpty =
      now - emptySinceMs >= env.ROOM_EMPTY_EXPIRATION_SECONDS * 1000;

    if (isExpiredByEmpty) {
      await emitAndExpireRoom(io, slug, "empty_timeout");
    }
    return;
  }

  if (room.emptySince) {
    await roomsService.clearRoomEmptySince(slug);
  }

  const lastMessageMs = new Date(room.lastMessageAt || room.createdAt).getTime();
  const isExpiredByInactivity =
    now - lastMessageMs >= env.ROOM_INACTIVE_EXPIRATION_SECONDS * 1000;

  if (isExpiredByInactivity) {
    await emitAndExpireRoom(io, slug, "inactivity_timeout");
  }
}

function startExpirationMonitor(io) {
  if (intervalHandle) {
    return;
  }

  intervalHandle = setInterval(async () => {
    if (running) {
      return;
    }

    try {
      running = true;
      const activeRooms = await roomsService.listActiveRooms();
      for (const slug of activeRooms) {
        await evaluateRoom(io, slug);
      }
    } catch (error) {
      console.error("[expiration] monitor failed:", error.message);
    } finally {
      running = false;
    }
  }, CHECK_INTERVAL_MS);
}

function stopExpirationMonitor() {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}

module.exports = {
  startExpirationMonitor,
  stopExpirationMonitor
};
