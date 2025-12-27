const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const db = require("./db");

const app = express();
const PORT = 8000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public")); // serve frontend

// ==================
// Routes
// ==================

// Add a record
app.post("/add", (req, res) => {
  const {
    name, nation, birthday, population,
    city, food, culture, sports, stars, imageUrl
  } = req.body;

  const sql = "INSERT INTO homeland SET ?";
  const data = { name, nation, birthday, population, city, food, culture, sports, stars, imageUrl };

  db.query(sql, data, (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Insert failed" });
    }
    res.json({ message: "Record added", id: result.insertId });
  });
});

// Get all records
app.get("/all", (req, res) => {
  const sql = "SELECT * FROM homeland ORDER BY id DESC";
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ message: "Fetch failed" });
    res.json(results);
  });
});

// Update record
app.put("/update/:id", (req, res) => {
  const id = req.params.id;
  const { name, nation, birthday, population, city, food, culture, sports, stars, imageUrl } = req.body;

  const sql = "UPDATE homeland SET ? WHERE id = ?";
  db.query(sql, [{ name, nation, birthday, population, city, food, culture, sports, stars, imageUrl }, id], (err) => {
    if (err) return res.status(500).json({ message: "Update failed" });
    res.json({ message: "Record updated" });
  });
});

// Delete record
app.delete("/delete/:id", (req, res) => {
  const id = req.params.id;
  const sql = "DELETE FROM homeland WHERE id = ?";
  db.query(sql, [id], (err) => {
    if (err) return res.status(500).json({ message: "Delete failed" });
    res.json({ message: "Record deleted" });
  });
});

// Analysis: Nation distribution
app.get("/analysis/nation", (req, res) => {
  const sql = `
    SELECT nation, COUNT(*) AS total
    FROM homeland
    GROUP BY nation
    ORDER BY total DESC
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ message: "Analysis failed" });
    res.json(results);
  });
});

// Start server
app.listen(PORT, () => console.log(`✅ Server running at http://localhost:${PORT}`));
