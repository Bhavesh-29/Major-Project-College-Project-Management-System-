import express, { response } from "express"
import { registerUser,
    forgotPassword,
    getUser,
    getAllUsers,
    login,
    logout,
    resetPassword,
 } from "../controllers/authController.js"
import multer from "multer";
import { isAuthenticated } from "../middlewares/authmiddleware.js";

const router  = express.Router();


router.post("/register", registerUser);
router.post("/login", login);
router.get("/me",isAuthenticated, getUser);
router.get("/logout",isAuthenticated, logout);
router.post("/password/forgot", forgotPassword);
router.put("/password/reset/:token", resetPassword);
router.get("/all-users", isAuthenticated, getAllUsers);

export default router;