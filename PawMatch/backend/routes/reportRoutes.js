const express = require("express");
const { getReports } = require("../controllers/reportController");
const { authenticate, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticate, adminOnly, getReports);

module.exports = router;