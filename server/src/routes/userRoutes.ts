import express from "express";
import { exportAccount } from "../controllers/exportController";
import { changePassword, updateProfile } from "../controllers/userController";

const router = express.Router();

router.patch("/me", updateProfile);
router.get("/me/export", exportAccount);
router.put("/me/password", changePassword);

export default router;
