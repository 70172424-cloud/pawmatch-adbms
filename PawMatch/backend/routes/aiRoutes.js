const express = require("express");
const { matchPet } = require("../controllers/aiController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.post("/match", authenticate, matchPet);

module.exports = router;