const express = require("express");
const router = express.Router();
const facultyController = require("../controllers/facultyController");
const { verifyToken, requireRole } = require("../middleware/auth");

router.get("/", verifyToken, facultyController.getAllFaculty);
router.get("/:id", verifyToken, facultyController.getFacultyById);
router.post("/", verifyToken, requireRole("ADMIN"), facultyController.createFaculty);
router.put("/:id", verifyToken, requireRole("ADMIN"), facultyController.updateFaculty);
router.delete("/:id", verifyToken, requireRole("ADMIN"), facultyController.deleteFaculty);

module.exports = router;
