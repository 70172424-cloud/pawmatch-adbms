const { connectDB, client } = require("../../backend/config/db");

async function createIndexes() {
    try {
        const db = await connectDB();

        await db.collection("pets").createIndex({ type: 1 });

        await db.collection("pets").createIndex(
            { petId: 1 }, { unique: true }
        );

        await db.collection("pets").createIndex({
            type: 1, availability: 1
        });

        await db.collection("users").createIndex(
            { email: 1 }, { unique: true }
        );

        await db.collection("applications").createIndex(
            { userId: 1, petId: 1 }, { unique: true }
        );

        await db.collection("adoptions").createIndex(
            { petId: 1 }, { unique: true }
        );

        console.log("All indexes created successfully");
    } catch (error) {
        console.error(error.message);
    } finally {
        await client.close();
    }
}

createIndexes();