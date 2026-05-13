const { Router } = require("express");
const sessionAuth = require("../middlewares/sessionAuth");
const roomsController = require("../controllers/rooms.controller");

const router = Router();

router.post("/", roomsController.createRoom);
router.get("/:slug/status", roomsController.getRoomStatus);
router.post("/:slug/join", roomsController.joinRoom);
router.get("/:slug/messages", sessionAuth, roomsController.getRecentMessages);

module.exports = router;
