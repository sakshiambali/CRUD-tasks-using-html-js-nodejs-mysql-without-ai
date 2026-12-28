const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const path = require("node:path");
const { randomBytes, scrypt } = require("node:crypto");
const { promisify } = require("node:util");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const scryptAsync = promisify(scrypt);

app.use(cors());
app.use(express.json({ limit: "10kb" }));

const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "crud task",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
}).promise();

function validateUser(payload, requirePassword) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        return { errors: ["Request body must be a JSON object."] };
    }

    const errors = [];
    const FIRSTName = typeof payload.FIRSTName === "string" ? payload.FIRSTName.trim() : "";
    const LASTName = typeof payload.LASTName === "string" ? payload.LASTName.trim() : "";
    const emailID = typeof payload.emailID === "string" ? payload.emailID.trim().toLowerCase() : "";
    let password;

    if (!FIRSTName || FIRSTName.length > 255) {
        errors.push("First name is required and must be 255 characters or fewer.");
    }
    if (!LASTName || LASTName.length > 255) {
        errors.push("Last name is required and must be 255 characters or fewer.");
    }
    if (
        !emailID ||
        emailID.length > 255 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailID)
    ) {
        errors.push("Enter a valid email address of 255 characters or fewer.");
    }

    if (requirePassword || payload.password !== undefined) {
        if (typeof payload.password !== "string") {
            errors.push("Password must be text.");
        } else if (payload.password.length === 0 && !requirePassword) {
            password = undefined;
        } else if (payload.password.length < 8 || payload.password.length > 128) {
            errors.push("Password must be between 8 and 128 characters.");
        } else {
            password = payload.password;
        }
    }

    return {
        errors,
        user: { FIRSTName, LASTName, emailID, password }
    };
}

function getUserId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function hashPassword(password) {
    const salt = randomBytes(16).toString("hex");
    const key = await scryptAsync(password, salt, 64);
    return `scrypt$${salt}$${Buffer.from(key).toString("hex")}`;
}

function sendDatabaseError(res, error, operation) {
    console.error(`${operation} database error:`, error);

    if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
            message: "That email address is already registered.",
            code: error.code
        });
    }

    return res.status(500).json({
        message: `${operation} failed because of a database error. Check the server terminal for details.`,
        code: error.code || "DATABASE_ERROR"
    });
}

app.post("/api/users", async (req, res) => {
    const { errors, user } = validateUser(req.body, true);
    if (errors.length > 0) {
        return res.status(400).json({ message: errors.join(" ") });
    }

    try {
        const passwordHash = await hashPassword(user.password);
        const [result] = await db.execute(
            `INSERT INTO users (FIRSTName, LASTName, emailId, password)
             VALUES (?, ?, ?, ?)`,
            [user.FIRSTName, user.LASTName, user.emailID, passwordHash]
        );

        return res.status(201).json({
            message: "User registered successfully.",
            id: result.insertId
        });
    } catch (error) {
        return sendDatabaseError(res, error, "Registration");
    }
});

app.get("/api/users", async (req, res) => {
    try {
        const [users] = await db.query(
            `SELECT id, FIRSTName, LASTName, emailId AS emailID
             FROM users
             ORDER BY id DESC`
        );

        return res.status(200).json({ users });
    } catch (error) {
        return sendDatabaseError(res, error, "Loading users");
    }
});

app.put("/api/users/:id", async (req, res) => {
    const id = getUserId(req.params.id);
    if (!id) {
        return res.status(400).json({ message: "User ID must be a positive integer." });
    }

    const { errors, user } = validateUser(req.body, false);
    if (errors.length > 0) {
        return res.status(400).json({ message: errors.join(" ") });
    }

    try {
        let result;
        if (user.password) {
            const passwordHash = await hashPassword(user.password);
            [result] = await db.execute(
                `UPDATE users
                 SET FIRSTName = ?, LASTName = ?, emailId = ?, password = ?
                 WHERE id = ?`,
                [user.FIRSTName, user.LASTName, user.emailID, passwordHash, id]
            );
        } else {
            [result] = await db.execute(
                `UPDATE users
                 SET FIRSTName = ?, LASTName = ?, emailId = ?
                 WHERE id = ?`,
                [user.FIRSTName, user.LASTName, user.emailID, id]
            );
        }

        if (result.affectedRows === 0) {
            const [rows] = await db.execute("SELECT id FROM users WHERE id = ?", [id]);
            if (rows.length === 0) {
                return res.status(404).json({ message: "User not found." });
            }
        }

        return res.status(200).json({ message: "User updated successfully." });
    } catch (error) {
        return sendDatabaseError(res, error, "Updating user");
    }
});

app.delete("/api/users/:id", async (req, res) => {
    const id = getUserId(req.params.id);
    if (!id) {
        return res.status(400).json({ message: "User ID must be a positive integer." });
    }

    try {
        const [result] = await db.execute("DELETE FROM users WHERE id = ?", [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found." });
        }

        return res.status(200).json({ message: "User deleted successfully." });
    } catch (error) {
        return sendDatabaseError(res, error, "Deleting user");
    }
});

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/script.js", (req, res) => {
    res.sendFile(path.join(__dirname, "script.js"));
});

app.use("/api", (req, res) => {
    res.status(404).json({ message: "API endpoint not found." });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ message: "Request body must contain valid JSON." });
    }
    if (error.type === "entity.too.large") {
        return res.status(413).json({ message: "Request body is too large." });
    }

    console.error("Unexpected server error:", error);
    return res.status(500).json({ message: "Unexpected server error." });
});

async function startServer() {
    await db.query("SELECT 1");
    console.log(`Connected to MySQL database "${process.env.DB_NAME || "crud task"}".`);

    app.listen(PORT, () => {
        console.log(`Application is ready at http://localhost:${PORT}`);
    });
}

startServer().catch((error) => {
    console.error("Could not connect to MySQL. Check your database settings:", error);
    process.exitCode = 1;
});
