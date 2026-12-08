const express = require("express");
const router = express.Router();
const departmentController = require("../controllers/departmentController");
const { verifyToken, requireRole } = require("../middleware/auth");

router.get("/", verifyToken, departmentController.getAllDepartments);
router.get("/:id", verifyToken, departmentController.getDepartmentById);
router.post("/", verifyToken, requireRole("ADMIN"), departmentController.createDepartment);
router.put("/:id", verifyToken, requireRole("ADMIN"), departmentController.updateDepartment);
router.delete("/:id", verifyToken, requireRole("ADMIN"), departmentController.deleteDepartment);

module.exports = router;
