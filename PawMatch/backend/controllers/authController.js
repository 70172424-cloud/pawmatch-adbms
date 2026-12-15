const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getDB } = require("../config/db");

function validRegistration(name, email, password, phone) {
    return [name, email, password, phone].every(
        value => typeof value === "string" && value.trim()
    ) && password.length >= 6;
}

async function createUser(name, email, password, phone) {
    const passwordHash = await bcrypt.hash(password, 10);

    return getDB().collection("users").insertOne({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash,
        phone: phone.trim(),
        role: "user"
    });
}

async function signup(req, res) {
    try {
        const { name, email, password, phone } = req.body || {};

        if (!validRegistration(name, email, password, phone)) {
            return res.status(400).json({
                message: "All fields required. Password must have at least 6 characters."
            });
        }

        const existingUser = await getDB()
            .collection("users")
            .findOne({ email: email.trim().toLowerCase() });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        await createUser(name, email, password, phone);

        console.log("Signup successful");

        res.status(201).json({
            message: "Account created successfully"
        });

    } catch (error) {
        handleSignupError(error, res);
    }
}

function handleSignupError(error, res) {
    console.error("SIGNUP ERROR:", error.name);
    console.error("ERROR CODE:", error.code);

    if (error.code === 11000) {
        return res.status(409).json({
            message: "Email already registered"
        });
    }

    if (error.code === 121) {
        return res.status(400).json({
            message: "User data does not match database validation rules"
        });
    }

    if (error.name === "MongoServerSelectionError") {
        return res.status(503).json({
            message: "MongoDB connection unavailable"
        });
    }

    res.status(500).json({
        message: "Signup failed. Check backend terminal."
    });
}

async function login(req, res) {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== "string" ||
            typeof password !== "string") {
            return res.status(400).json({
                message: "Email and password required"
            });
        }

        const user = await getDB().collection("users").findOne({
            email: email.trim().toLowerCase()
        });

        if (!user || typeof user.passwordHash !== "string" ||
            !(await bcrypt.compare(password, user.passwordHash))) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        sendLoginResponse(user, res);

    } catch (error) {
        console.error("LOGIN ERROR:", error.name);
        console.error("ERROR CODE:", error.code);

        res.status(500).json({
            message: "Login failed. Check backend terminal."
        });
    }
}

function sendLoginResponse(user, res) {
    const token = jwt.sign(
        {
            id: user._id.toString(),
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "2h" }
    );

    console.log("Login successful");

    res.json({
        token,
        role: user.role,
        name: user.name
    });
}

module.exports = { signup, login };