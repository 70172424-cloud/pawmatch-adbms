const jwt = require("jsonwebtoken");

function authenticate(req, res, next) {
    try {
        const header = req.headers.authorization || "";
        if (!header.startsWith("Bearer ")) {
            return res.status(401).json({ message: "Login required" });
        }

        req.user = jwt.verify(
            header.slice(7),
            process.env.JWT_SECRET
        );

        next();
    } catch (error) {
        res.status(401).json({ message: "Invalid or expired token" });
    }
}

function adminOnly(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
    }

    next();
}

module.exports = { authenticate, adminOnly };