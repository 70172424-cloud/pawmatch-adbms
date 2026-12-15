const { getDB } = require("../config/db");

async function getPets(req, res) {
    try {
        const db = getDB();

        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 10);

        if (!Number.isInteger(page) || page < 1 ||
            !Number.isInteger(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({ message: "Invalid pagination" });
        }

        const filter = {};

        if (req.query.type) {
            filter.type = req.query.type;
        }

        const pets = await db.collection("pets")
            .find(filter)
            .project({
                _id: 0, petId: 1, name: 1, type: 1,
                breed: 1, age: 1, availability: 1
            })
            .sort({ petId: 1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray();

        const total = await db.collection("pets").countDocuments(filter);
        res.json({ page, total, totalPages: Math.ceil(total / limit), pets });
    } catch (error) {
        res.status(500).json({ message: "Unable to fetch pets" });
    }
}

async function getPetById(req, res) {
    try {
        const petId = Number(req.params.id);

        if (!Number.isSafeInteger(petId) || petId < 1) {
            return res.status(400).json({
                message: "Invalid pet ID"
            });
        }

        const pet = await getDB().collection("pets")
            .findOne(
                { petId },
                { projection: { _id: 0 } }
            );

        if (!pet) {
            return res.status(404).json({
                message: "Pet not found"
            });
        }

        res.json(pet);

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch pet"
        });
    }
}

module.exports = { getPets, getPetById };