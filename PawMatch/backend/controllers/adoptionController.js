
const { getDB, client } = require("../config/db");
const { ObjectId } = require("../node_modules/mongodb");

async function applyForAdoption(req, res) {
    try {
        const db = getDB();
        const { petId, reason } = req.body;

        if (!Number.isSafeInteger(petId) || petId < 1 ||
            typeof reason !== "string" || !reason.trim()) {
            return res.status(400).json({ message: "Invalid application" });
        }

        const pet = await db.collection("pets").findOne({
            petId,
            availability: "Available"
        });

        if (!pet) {
            return res.status(409).json({ message: "Pet not available" });
        }

        await db.collection("applications").insertOne({
            userId: req.user.id,
            petId,
            reason,
            status: "Pending",
            date: new Date()
        });

        res.status(201).json({ message: "Application submitted" });
    } catch (error) {
        res.status(error.code === 11000 ? 409 : 500).json({
            message: error.code === 11000
                ? "You already applied for this pet" : "Application failed"
        });
    }
}

async function getMyApplications(req, res) {
    try {
        const applications = await getDB().collection("applications")
            .find({ userId: req.user.id })
            .sort({ date: -1 })
            .toArray();

        res.json(applications);
    } catch (error) {
        res.status(500).json({ message: "Unable to load applications" });
    }
}

async function getAllApplications(req, res) {
    try {
        const applications = await getDB().collection("applications")
            .find()
            .sort({ date: -1 })
            .limit(100)
            .toArray();

        res.json(applications);
    } catch (error) {
        res.status(500).json({ message: "Unable to load applications" });
    }
}

async function performAdoption(id, session, testRollback) {
    const db = getDB();

    const application = await db.collection("applications").findOne(
        { _id: id, status: "Pending" }, { session }
    );

    if (!application) throw new Error("Pending application not found");

    const result = await db.collection("pets").updateOne(
        { petId: application.petId, availability: "Available" },
        { $set: { availability: "Adopted" } },
        { session }
    );

    if (result.matchedCount === 0) {
        throw new Error("Pet already adopted");
    }

    if (testRollback) throw new Error("Intentional rollback test");

    await db.collection("applications").updateOne(
        { _id: id, status: "Pending" },
        { $set: { status: "Approved" } }, { session }
    );

    await db.collection("adoptions").insertOne({
        petId: application.petId,
        userId: application.userId,
        applicationId: id,
        adoptionDate: new Date()
    }, { session });
}

async function approveApplication(req, res) {
    const session = client.startSession();

    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid ID" });
        }

        await session.withTransaction(() => performAdoption(
            new ObjectId(req.params.id),
            session,
            req.body?.testRollback === true
        ));

        res.json({ message: "Adoption approved. Transaction committed." });
    } catch (error) {
        console.error(error.message);
        res.status(409).json({ message: "Adoption failed: " + error.message });
    } finally {
        await session.endSession();
    }
}

async function rejectApplication(req, res) {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid ID" });
        }

        const result = await getDB().collection("applications").updateOne(
            { _id: new ObjectId(req.params.id), status: "Pending" },
            { $set: { status: "Rejected" } }
        );

        if (!result.matchedCount) {
            return res.status(409).json({ message: "Application not pending" });
        }

        res.json({ message: "Application rejected" });
    } catch (error) {
        res.status(500).json({ message: "Rejection failed" });
    }
}

module.exports = {
    applyForAdoption,
    getMyApplications,
    getAllApplications,
    approveApplication,
    rejectApplication
};
