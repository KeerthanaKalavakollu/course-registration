const express = require("express");
const router = express.Router();
const semesterController = require("../controllers/semesterController");
const { verifyToken, requireRole } = require("../middleware/auth");

router.get("/", verifyToken, semesterController.getAllSemesters);
router.get("/:id", verifyToken, semesterController.getSemesterById);
router.post("/", verifyToken, requireRole("ADMIN"), semesterController.createSemester);
router.put("/:id", verifyToken, requireRole("ADMIN"), semesterController.updateSemester);
router.delete("/:id", verifyToken, requireRole("ADMIN"), semesterController.deleteSemester);

module.exports = router;
