const router = require("express").Router();
const db = require("../config/db");
const auth = require("../middleware/authMiddleware");

router.post("/execute", auth, (req, res) => {
  const { status, projectId, testcaseId } = req.body;

  db.query(
    "INSERT INTO executions(status, project_id) VALUES(?, ?)",
    [status, projectId || null],
    (err, result) => {
      if (err) return res.status(500).send(err);
      res.status(201).json({ message: "Execution recorded", id: result.insertId });
    }
  );
});

module.exports = router;
