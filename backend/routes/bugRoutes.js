const router = require("express").Router();
const db = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");
const { requireRole } = require("../middleware/roleMiddleware");

// Create a bug - ONLY TESTER can report bugs
router.post("/bug", requireRole('tester'), (req, res) => {
    const { title, description, projectId } = req.body;

    // Validate input
    if (!title || !description) {
        return res.status(400).json({ error: "Title and description are required" });
    }

    db.query(
        "INSERT INTO bugs(title, description, project_id, created_by, status) VALUES(?, ?, ?, ?, ?)",
        [title, description, projectId || null, req.user.id, 'open'],
        (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ error: "Failed to add bug" });
            }
            res.status(201).json({ message: "Bug reported successfully", id: result.insertId });
        }
    );
});

// Get all bugs - Everyone can view
router.get("/bugs", authMiddleware, (req, res) => {
    const projectId = req.query.projectId;
    let sql = "SELECT * FROM bugs";
    const params = [];
    if (projectId) {
        sql += " WHERE project_id = ?";
        params.push(projectId);
    }
    db.query(sql, params, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: "Failed to fetch bugs" });
        }
        res.json(results);
    });
});

// Update bug status - ONLY DEVELOPER can fix bugs
router.put("/bug/:id", requireRole('developer'), (req, res) => {
    const { title, description, status } = req.body;
    const validStatuses = ['open', 'in_progress', 'fixed', 'closed'];
    
    if (status && !validStatuses.includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
    }

    db.query(
        "UPDATE bugs SET title=?, description=?, status=? WHERE id=?",
        [title, description, status, req.params.id],
        (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ error: "Failed to update bug" });
            }
            if (result.affectedRows === 0) {
                return res.status(404).json({ error: "Bug not found" });
            }
            res.json({ message: "Bug updated successfully" });
        }
    );
});

// Delete bug - ONLY ADMIN can delete
router.delete("/bug/:id", requireRole('admin'), (req, res) => {
    db.query("DELETE FROM bugs WHERE id=?", [req.params.id], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: "Failed to delete bug" });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Bug not found" });
        }
        res.json({ message: "Bug deleted successfully" });
    });
});

module.exports = router;