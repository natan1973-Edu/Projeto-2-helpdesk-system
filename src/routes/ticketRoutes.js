const express = require("express");
const {
  listTickets,
  create,
  updateStatus
} = require("../controllers/ticketController");
const { requireAuth } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(requireAuth);
router.get("/", listTickets);
router.post("/", create);
router.patch("/:id/status", updateStatus);

module.exports = router;
