const express = require("express");
const controller = require("../controllers/adoptionController");
const { authenticate, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.post("/", authenticate, controller.applyForAdoption);

router.get("/mine", authenticate, controller.getMyApplications);

router.get("/", authenticate, adminOnly, controller.getAllApplications);

router.patch("/:id/approve",
    authenticate, adminOnly, controller.approveApplication);

router.patch("/:id/reject",
    authenticate, adminOnly, controller.rejectApplication);

module.exports = router;