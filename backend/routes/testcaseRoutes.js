const router = require("express").Router();
const db = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");
const { requireRole } = require("../middleware/roleMiddleware");

// Create a testcase - ONLY TESTER can create
router.post(
  "/testcase",
  authMiddleware,          // ✅ MUST come first
  requireRole("tester"),
  (req, res) => {
    // Accept both naming styles just in case
    const { title, description, expected_result, expectedResult } = req.body;
    const finalExpected = expected_result || expectedResult;

    if (!title || !description || !finalExpected) {
      return res.status(400).json({ error: "All fields required" });
    }

    const project_id = req.body.projectId || null;

    // ⚠️ Remove created_by if column does not exist
    const sql = `
      INSERT INTO testcases (title, description, expected_result, project_id)
      VALUES (?, ?, ?, ?)
    `;

    db.query(
      sql,
      [title, description, finalExpected, project_id],
      (err, result) => {
        if (err) {
          console.error("Add testcase SQL error:", err);
          return res.status(500).json({ error: "Failed to add testcase" });
        }
        res.status(201).json({ message: "Testcase added", id: result.insertId });
      }
    );
  }
);

// List testcases - Everyone can view (must be logged in)
router.get("/testcase", authMiddleware, (req, res) => {
  const projectId = req.query.projectId;
  let sql = "SELECT * FROM testcases";
  const params = [];

  if (projectId) {
    sql += " WHERE project_id = ?";
    params.push(projectId);
  }

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error("Fetch testcases SQL error:", err);
      return res.status(500).json({ error: "Failed to fetch testcases" });
    }
    res.json(results);
  });
});

// Update testcase - ONLY TESTER or ADMIN
router.put(
  "/testcase/:id",
  authMiddleware,
  requireRole("tester", "admin"),
  (req, res) => {
    const { title, description, expected_result, expectedResult } = req.body;
    const finalExpected = expected_result || expectedResult;

    db.query(
      "UPDATE testcases SET title=?, description=?, expected_result=? WHERE id=?",
      [title, description, finalExpected, req.params.id],
      (err, result) => {
        if (err) {
          console.error("Update testcase SQL error:", err);
          return res.status(500).json({ error: "Failed to update testcase" });
        }
        if (result.affectedRows === 0) {
          return res.status(404).json({ error: "Testcase not found" });
        }
        res.json({ message: "Testcase updated successfully" });
      }
    );
  }
);

// Delete testcase - ONLY ADMIN
router.delete(
  "/testcase/:id",
  authMiddleware,
  requireRole("admin"),
  (req, res) => {
    db.query("DELETE FROM testcases WHERE id=?", [req.params.id], (err, result) => {
      if (err) {
        console.error("Delete testcase SQL error:", err);
        return res.status(500).json({ error: "Failed to delete testcase" });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Testcase not found" });
      }
      res.json({ message: "Testcase deleted successfully" });
    });
  }
);

module.exports = router;
