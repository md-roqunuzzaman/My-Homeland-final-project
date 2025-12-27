const mysql = require("mysql2");

// Change user/password/database if needed
const db = mysql.createConnection({
  host: "localhost",
  user: "roqun",
  password: "1612653084",
  database: "homeland_db"
});

db.connect(err => {
  if (err) {
    console.error("MySQL connection error:", err);
    process.exit(1);
  }
  console.log("✅ MySQL Connected");
});

module.exports = db;
