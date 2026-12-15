const { connectDB, client } = require("../../backend/config/db");

async function checkPerformance() {
    try {
        const db = await connectDB();
        const pets = db.collection("pets");

        const before = await pets.find({
            type: "Cat"
        }).hint({ $natural: 1 })
          .explain("executionStats");

        await pets.createIndex({ type: 1 });

        const after = await pets.find({
            type: "Cat"
        }).hint({ type: 1 })
          .explain("executionStats");

        console.table([
            {
                Test: "Before Index",
                Documents: before.executionStats.totalDocsExamined,
                Time: before.executionStats.executionTimeMillis + " ms"
            },
            {
                Test: "After Index",
                Documents: after.executionStats.totalDocsExamined,
                Time: after.executionStats.executionTimeMillis + " ms"
            }
        ]);

    } catch (error) {
        console.error(error.message);
    } finally {
        await client.close();
    }
}

checkPerformance();