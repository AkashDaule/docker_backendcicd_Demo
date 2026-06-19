const express = require("express");
const router = express.Router();
const { body } = require("express-validator");
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
} = require("../controllers/userController");

const createValidation = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("Valid email is required"),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("role").optional().isIn(["user", "admin"]).withMessage("Role must be user or admin"),
];

const updateValidation = [
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
  body("email").optional().isEmail().withMessage("Valid email is required"),
  body("role").optional().isIn(["user", "admin"]).withMessage("Role must be user or admin"),
];

router.get("/", getAllUsers);
router.get("/:id", getUserById);
router.post("/", createValidation, createUser);
router.put("/:id", updateValidation, updateUser);
router.delete("/:id", deleteUser);
router.patch("/:id/status", toggleUserStatus);

module.exports = router;
