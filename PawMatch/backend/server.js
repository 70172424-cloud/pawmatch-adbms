const express = require("express");
const path = require("path");
const { connectDB, getDB } = require("./config/db");

const petRoutes = require("./routes/petRoutes");
const authRoutes = require("./routes/authRoutes");
const adoptionRoutes = require("./routes/adoptionRoutes");
const reportRoutes = require("./routes/reportRoutes");
const aiRoutes = require("./routes/aiRoutes");

const app = express();
const PORT = Number(process.env.PORT || 5001);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
    console.log(req.method, req.path);
    next();
});

app.use("/api/pets", petRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/adoptions", adoptionRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/ai", aiRoutes);

app.get("/api/health", async (req, res) => {
    try {
        await getDB().command({ ping: 1 });

        res.json({
            message: "PawMatch API is working",
            database: "Connected",
            databaseName: getDB().databaseName,
            port: PORT
        });

    } catch (error) {
        res.status(503).json({
            message: "Database connection failed"
        });
    }
});

app.use(express.static(
    path.join(__dirname, "../frontend")
));

app.use("/api", (req, res) => {
    res.status(404).json({
        message: "API route not found"
    });
});

async function startServer() {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing from .env");
        }

        await connectDB();

        const server = app.listen(PORT);

        server.on("listening", () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });

        server.on("error", (error) => {
            console.error("Server Error:", error.message);
            process.exit(1);
        });

    } catch (error) {
        console.error("Startup Error:", error.message);
        process.exit(1);
    }
}

startServer();