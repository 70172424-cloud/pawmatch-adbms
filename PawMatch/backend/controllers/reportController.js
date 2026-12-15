const { getDB } = require("../config/db");

async function getReports(req, res) {
    try {
        const db = getDB();

        const categories = await db.collection("pets").aggregate([
            { $match: { availability: "Available" } },
            { $group: { _id: "$type", total: { $sum: 1 } } },
            { $sort: { total: -1 } }
        ]).toArray();

        const adoptions = await db.collection("adoptions").aggregate([
            {
                $lookup: {
                    from: "pets",
                    localField: "petId",
                    foreignField: "petId",
                    as: "pet"
                }
            },
            { $unwind: "$pet" },
            { $group: { _id: "$pet.type", total: { $sum: 1 } } },
            { $sort: { total: -1 } }
        ]).toArray();

        res.json({
            totalPets: await db.collection("pets").countDocuments(),
            totalApplications: await db.collection("applications").countDocuments(),
            totalAdoptions: await db.collection("adoptions").countDocuments(),
            categories,
            adoptions
        });
    } catch (error) {
        res.status(500).json({ message: "Report generation failed" });
    }
}

module.exports = { getReports };