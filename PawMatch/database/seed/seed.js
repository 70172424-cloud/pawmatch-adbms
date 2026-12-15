const { connectDB, client } = require("../../backend/config/db");

async function seedData() {
    try {
        const db = await connectDB();
        const pets = db.collection("pets");

        if (await pets.countDocuments() > 0) {
            console.log("Pets already exist. Seed skipped.");
            return;
        }

        const names = ["Luna", "Milo", "Bella", "Coco", "Leo", "Max"];

        const types = ["Cat", "Dog", "Rabbit", "Bird"];

        const breeds = ["Persian", "Labrador", "Dutch", "Parrot"];

        const data = [];

        for (let i = 0; i < 10000; i++) {
            data.push({
                petId: i + 1,
                name: names[i % 6],
                type: types[i % 4],
                breed: breeds[i % 4],
                age: (i % 10) + 1,
                location: "Lahore",
                vaccinated: i % 3 !== 0,
                availability: "Available",
                isDemo: true
            });
        }

        const result = await pets.insertMany(data);

        console.log(result.insertedCount + " Pets Inserted Successfully");

    } catch (error) {
        console.error(error.message);
    } finally {
        await client.close();
    }
}

seedData();