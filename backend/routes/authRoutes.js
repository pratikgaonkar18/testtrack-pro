const express = require("express");
const router = express.Router();
const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_key";

// Password validation criteria
function validatePassword(password) {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  if (password.length < minLength) {
    return { valid: false, message: "Password must be at least 8 characters long" };
  }
  if (!hasUpperCase) {
    return { valid: false, message: "Password must contain an uppercase letter" };
  }
  if (!hasLowerCase) {
    return { valid: false, message: "Password must contain a lowercase letter" };
  }
  if (!hasNumber) {
    return { valid: false, message: "Password must contain a number" };
  }
  if (!hasSpecialChar) {
    return { valid: false, message: "Password must contain a special character (!@#$%^&* etc)" };
  }
  return { valid: true };
}

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email and password required" });
  
  try { console.log('Login attempt for', email); } catch(e){}

  db.query("SELECT * FROM users WHERE email=?", [email], async (err, results) => {
    if (err) {
      console.log("Database Error:", err);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) return res.status(401).json({ message: "Invalid credentials" });

    const user = results[0];
    try { console.log('Found user:', user.email, 'role=', user.role); } catch(e){}
    
    try {
      const isBcryptHash = typeof user.password === 'string' && /^\$2[aby]\$/.test(user.password);

      if (isBcryptHash) {
        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ message: "Invalid credentials" });
      } else {
        if (password !== user.password) return res.status(401).json({ message: "Invalid credentials" });
        try {
          const newHash = await bcrypt.hash(password, 10);
          db.query('UPDATE users SET password=? WHERE id=?', [newHash, user.id], (err) => {
            if (err) console.log('Password migrate update error:', err);
            else console.log('Migrated user to hashed password:', user.email);
          });
        } catch (e) {
          console.log('Password migration hashing error:', e);
        }
      }

      const token = jwt.sign({ 
        id: user.id, 
        email: user.email, 
        role: user.role || 'tester' 
      }, JWT_SECRET, { expiresIn: "8h" });
      
      try { console.log('Issuing token for', user.email); } catch (e) {}
      try { res.setHeader('Authorization', 'Bearer ' + token); } catch(e){}
      res.json({ 
        success: true, 
        token, 
        role: user.role || 'tester',
        email: user.email 
      });
    } catch (e) {
      console.log("Bcrypt error:", e);
      res.status(500).json({ message: "Authentication failed" });
    }
  });
});

router.post("/register", (req, res) => {
  const { email, password, role } = req.body;
  console.log("Registering user - email:", email);

  // ONLY allow tester registration from public signup
  // Developer and Admin must be created by Admin user only
  if (role && role !== 'tester') {
    return res.status(403).json({ 
      message: "Only Tester accounts can be created through self-registration. Contact admin for Developer/Admin account." 
    });
  }

  const userRole = 'tester'; // Force tester role for public registration

  // Validate password
  const passwordValidation = validatePassword(password);
  if (!passwordValidation.valid) {
    return res.status(400).json({ message: passwordValidation.message });
  }

  // Check if user already exists
  db.query("SELECT * FROM users WHERE email=?", [email], async (err, result) => {
    if (err) {
      console.log("Database Error:", err);
      return res.status(500).json({ message: "Database error" });
    }

    if (result.length > 0) {
      console.log("User already exists");
      return res.status(400).json({ message: "Email already registered" });
    }

    try {
      const hashed = await bcrypt.hash(password, 10);
      db.query(
        "INSERT INTO users (email, password, role) VALUES (?, ?, ?)",
        [email, hashed, userRole],
        (err, result) => {
          if (err) {
            console.log("Database Error:", err);
            return res.status(500).json({ message: "Registration failed" });
          }

          console.log("User registered successfully as Tester");
          res.json({ 
            success: true, 
            message: "Registration successful! Please login with your credentials.",
            role: userRole 
          });
        }
      );
    } catch (e) {
      console.log("Hashing error:", e);
      return res.status(500).json({ message: "Registration failed" });
    }
  });
});

// Get current user info
router.get("/user", require("../middleware/authMiddleware"), (req, res) => {
  db.query("SELECT id, email, role FROM users WHERE id=?", [req.user.id], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Database error" });
    }
    if (results.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(results[0]);
  });
});

module.exports = router;
