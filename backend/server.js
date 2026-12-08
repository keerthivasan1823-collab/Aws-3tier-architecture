
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const db = require("./db");

const app = express();

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || true
}));

app.use(express.json());

// HEALTH CHECK
app.get("/api/health", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            message: "Backend and MySQL connected"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database connection failed"
        });
    }
});

// GET ALL USERS
app.get("/api/users", async (req, res) => {
    try {
        const [users] = await db.execute(
            "SELECT id, username, email FROM users ORDER BY id DESC"
        );

        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Unable to fetch users" });
    }
});

// GET SINGLE USER
app.get("/api/users/:id", async (req, res) => {
    try {
        const [users] = await db.execute(
            "SELECT id, username, email FROM users WHERE id = ?",
            [req.params.id]
        );

        if (users.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json(users[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Unable to fetch user" });
    }
});

// ADD USER
app.post("/api/users", async (req, res) => {
    try {
        const { username, password, email } = req.body;

        if (!username || !password || !email) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.execute(
            `INSERT INTO users (username, password, email)
             VALUES (?, ?, ?)`,
            [username, hashedPassword, email]
        );

        res.status(201).json({
            id: result.insertId,
            message: "User added successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({
            message: error.code === "ER_DUP_ENTRY"
                ? "Email already exists"
                : "Unable to add user"
        });
    }
});

// UPDATE USER
app.put("/api/users/:id", async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email) {
            return res.status(400).json({
                message: "Username and email are required"
            });
        }

        let result;

        if (password) {
            const hashedPassword = await bcrypt.hash(password, 10);

            [result] = await db.execute(
                `UPDATE users
                 SET username = ?, email = ?, password = ?
                 WHERE id = ?`,
                [username, email, hashedPassword, req.params.id]
            );
        } else {
            [result] = await db.execute(
                `UPDATE users
                 SET username = ?, email = ?
                 WHERE id = ?`,
                [username, email, req.params.id]
            );
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({ message: "User updated successfully" });

    } catch (error) {
        console.error(error);

        res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({
            message: error.code === "ER_DUP_ENTRY"
                ? "Email already exists"
                : "Unable to update user"
        });
    }
});

// DELETE USER
app.delete("/api/users/:id", async (req, res) => {
    try {
        const [result] = await db.execute(
            "DELETE FROM users WHERE id = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({ message: "User deleted successfully" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Unable to delete user" });
    }
});

// DASHBOARD
app.get("/api/dashboard", async (req, res) => {
    try {
        const [[total]] = await db.execute(
            "SELECT COUNT(*) AS totalUsers FROM users"
        );

        res.json(total);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Unable to load dashboard" });
    }
});

// SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});
