const Groq = require("groq-sdk");
const { getDB } = require("../config/db");

async function getAvailablePets() {
    const pets = [];

    for (const type of ["Cat", "Dog", "Rabbit", "Bird"]) {
        const results = await getDB().collection("pets")
            .find({ availability: "Available", type })
            .project({
                _id: 0,
                petId: 1,
                name: 1,
                type: 1,
                breed: 1,
                age: 1
            })
            .limit(5)
            .toArray();

        pets.push(...results);
    }

    return pets;
}

async function matchPet(req, res) {
    try {
        const { message } = req.body;

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                message: "Please enter your preferences"
            });
        }

        const groq = new Groq({
            apiKey: process.env.GROQ_API_KEY
        });

        const pets = await getAvailablePets();

        const completion = await groq.chat.completions.create({
            model: process.env.GROQ_MODEL,
            messages: [
                {
                    role: "system",
                    content: `You are PawMatch AI Pet Assistant.
                    Recommend suitable pets from the provided database records.
                    Include pet name, pet ID, type and reason.
                    Never invent pet records or temperament.
                    Reply in English or Roman Urdu according to the user.
                    Mention that demo pets are fictional.
                    Available pets: ${JSON.stringify(pets)}`
                },
                {
                    role: "user",
                    content: message.slice(0, 1000)
                }
            ],
            temperature: 0.5,
            max_completion_tokens: 1500
        });

        res.json({
            reply: completion.choices[0].message.content
        });

    } catch (error) {
       console.error("AI Error:", error.message);
console.error("Status:", error.status);
console.error("Cause:", error.cause?.code || error.cause?.message);
        res.status(500).json({
            message: "AI assistant is temporarily unavailable"
        });
    }
}

module.exports = { matchPet };