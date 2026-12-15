const {
    connectDB,
    client
} = require("../../backend/config/db");

async function createValidators() {
    try {
        const db = await connectDB();

        const validator = {
            $jsonSchema: {
                bsonType: "object",
                required: [
                    "petId",
                    "name",
                    "type",
                    "breed",
                    "age",
                    "availability"
                ],
                properties: {
                    petId: {
                        bsonType: "int",
                        minimum: 1
                    },
                    name: {
                        bsonType: "string",
                        minLength: 1
                    },
                    type: {
                        enum: ["Cat", "Dog", "Rabbit", "Bird"]
                    },
                    breed: {
                        bsonType: "string"
                    },
                    age: {
                        bsonType: "int",
                        minimum: 0,
                        maximum: 50
                    },
                    availability: {
                        enum: ["Available", "Adopted"]
                    }
                }
            }
        };

        const collections = await db.listCollections({
            name: "pets"
        }).toArray();

        if (collections.length === 0) {
            await db.createCollection("pets", {
                validator
            });
        } else {
            await db.command({
                collMod: "pets",
                validator
            });
        }

        console.log("Schema Validation Created Successfully");

    } catch (error) {
        console.error(error.message);
    } finally {
        await client.close();
    }
}

createValidators();