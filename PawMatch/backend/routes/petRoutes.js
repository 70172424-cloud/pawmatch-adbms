const express = require("express");

const {
    getPets,
    getPetById
} = require("../controllers/petController");

const router = express.Router();

router.get("/", getPets);
router.get("/:id", getPetById);

module.exports = router;