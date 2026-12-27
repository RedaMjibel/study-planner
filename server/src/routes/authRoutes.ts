import express from "express";
import { rateLimit } from "express-rate-limit";
import { login, logout, me, register } from "../controllers/authController";
import { requireAuth } from "../middleware/auth";

const router = express.Router();

// Slows down password guessing. Successful sign-ins don't count.
const attempts = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again in 15 minutes." },
});

router.post("/register", attempts, register);
router.post("/login", attempts, login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

export default router;
