import express from "express";
import { changePassword, updateProfile } from "../controllers/userController";

const router = express.Router();

router.patch("/me", updateProfile);
router.put("/me/password", changePassword);

export default router;
