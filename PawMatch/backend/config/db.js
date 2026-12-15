const { MongoClient } = require("mongodb");
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, "../.env")
});

const client = new MongoClient(
    process.env.MONGO_URI,
    {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000
    }
);

let database;

async function connectDB() {
    try {
        await client.connect();

        database = client.db(process.env.DB_NAME);

        await database.command({ ping: 1 });

        console.log("MongoDB Connected Successfully");
        console.log("Database:", database.databaseName);

        return database;

    } catch (error) {
        console.error("Database Connection Error:", error.message);
        throw error;
    }
}

function getDB() {
    if (!database) {
        throw new Error("Database is not connected");
    }

    return database;
}

module.exports = {
    connectDB,
    getDB,
    client
};