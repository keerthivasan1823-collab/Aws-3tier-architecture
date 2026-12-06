
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || true
}));

app.use(express.json());

// TEST API
app.get("/api/health", async (req, res) => {

    try {

        await db.query("SELECT 1");

        res.json({
            message: "Backend and MySQL connected"
        });

    } catch (error) {

        res.status(500).json({
            message: "Database connection failed"
        });

    }

});

// GET ALL EMPLOYEES
app.get("/api/employees", async (req, res) => {

    try {

        const [result] = await db.query(
            "SELECT * FROM employees ORDER BY id DESC"
        );

        res.json(result);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

// GET SINGLE EMPLOYEE
app.get("/api/employees/:id", async (req, res) => {

    try {

        const [result] = await db.execute(
            "SELECT * FROM employees WHERE id = ?",
            [req.params.id]
        );

        if (result.length === 0) {
            return res.status(404).json({
                message: "Employee not found"
            });
        }

        res.json(result[0]);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

// ADD EMPLOYEE
app.post("/api/employees", async (req, res) => {

    try {

        const { name, email, department, salary } = req.body;

        if (!name || !email || !department || salary === undefined) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const [result] = await db.execute(
            `INSERT INTO employees
            (name, email, department, salary)
            VALUES (?, ?, ?, ?)`,
            [name, email, department, salary]
        );

        res.status(201).json({
            id: result.insertId,
            message: "Employee added successfully"
        });

    } catch (error) {

        res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({
            message: error.code === "ER_DUP_ENTRY"
                ? "Email already exists"
                : "Unable to add employee"
        });

    }

});

// UPDATE EMPLOYEE
app.put("/api/employees/:id", async (req, res) => {

    try {

        const { name, email, department, salary } = req.body;

        if (!name || !email || !department || salary === undefined) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const [result] = await db.execute(
            `UPDATE employees
            SET name = ?, email = ?, department = ?, salary = ?
            WHERE id = ?`,
            [name, email, department, salary, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Employee not found"
            });
        }

        res.json({
            message: "Employee updated successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

// DELETE EMPLOYEE
app.delete("/api/employees/:id", async (req, res) => {

    try {

        const [result] = await db.execute(
            "DELETE FROM employees WHERE id = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Employee not found"
            });
        }

        res.json({
            message: "Employee deleted successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

// DASHBOARD
app.get("/api/dashboard", async (req, res) => {

    try {

        const [[total]] = await db.query(
            "SELECT COUNT(*) AS totalEmployees FROM employees"
        );

        res.json(total);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

// SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {

    console.log(`Server running on port ${PORT}`);

});
