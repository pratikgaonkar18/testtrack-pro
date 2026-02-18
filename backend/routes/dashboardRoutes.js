const express = require("express");
const router = express.Router();
const db = require("../config/db");
const auth = require("../middleware/authMiddleware");

router.get("/dashboard-data", auth, (req, res) => {

  const sql = `
    SELECT
      (SELECT COUNT(*) FROM testcases) AS testcases,
      (SELECT COUNT(*) FROM bugs) AS bugs,
      (SELECT COUNT(*) FROM executions) AS executions
  `;

  db.query(sql, (err, result) => {
    if (err) {
      console.log("Dashboard Error:", err);
      return res.status(500).send(err);
    }
    console.log("Dashboard Data:", result[0]);
    res.json(result[0]);
  });
});

module.exports = router;
