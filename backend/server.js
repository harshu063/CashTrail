
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mysql = require("mysql2/promise");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
	host: process.env.DB_HOST,
	user: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
	database: process.env.DB_NAME,
	waitForConnections: true,
	connectionLimit: 10,
	queueLimit: 0,
});
(async () => {
	try {
		const connection = await pool.getConnection();
		console.log("MySQL connected");
		connection.release();
	} catch (err) {
		console.error("MySQL connection failed:", err.message);
	}
})();

app.get("/", async (req, res) => {
	try {
		return res.status(200).json({ status: "API running" });
	} catch (error) {
		return res.status(500).json({ error: "Internal server error" });
	}
});
app.get("/expense/:id", async (req, res) => {
	try {
		const { id } = req.params;

		// Basic validation (don’t skip this)
		if (!id || isNaN(id)) {
			return res.status(400).json({ error: "Invalid expense ID" });
		}

		const [rows] = await pool.query(
			"SELECT id, title, amount, category, date FROM expenses WHERE id = ?",
			[id]
		);

		if (rows.length === 0) {
			return res.status(404).json({ error: "Expense not found" });
		}

		return res.status(200).json(rows[0]);
	} catch (error) {
		console.error("FETCH SINGLE ERROR:", error);
		return res.status(500).json({ error: "Failed to fetch expense" });
	}
});

app.get("/expenses", async (req, res) => {
	try {
		const [rows] = await pool.query(
			"SELECT id, title, amount, category, date FROM expenses ORDER BY date DESC"
		);
		return res.status(200).json(rows);
	} catch (error) {
	console.error("EXPENSE FETCH ERROR:", error);
	return res.status(500).json({ error: error.message });
}
});

app.post("/expense", async (req, res) => {
	try {
		const { title, amount, category, date } = req.body;

		if (!title || amount === undefined || amount === null || amount === "") {
			return res.status(400).json({ error: "title and amount are required" });
		}

		const [result] = await pool.query(
			"INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)",
			[title, amount, category || null, date || null]
		);

		return res.status(201).json({
			id: result.insertId,
			title,
			amount,
			category: category || null,
			date: date || null,
		});
	} catch (error) {
		return res.status(500).json({ error: "Failed to create expense" });
	}
});

app.delete("/expense/:id", async (req, res) => {
	try {
		const { id } = req.params;

		const [result] = await pool.query("DELETE FROM expenses WHERE id = ?", [id]);

		if (result.affectedRows === 0) {
			return res.status(400).json({ error: "Expense not found" });
		}

		return res.status(200).json({ message: "Expense deleted successfully" });
	} catch (error) {
		return res.status(500).json({ error: "Failed to delete expense" });
	}
});
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});
app.listen(PORT, () => {
	console.log(`Server running on port ${PORT}`);
});

