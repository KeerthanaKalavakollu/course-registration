const express = require("express");
const router = express.Router();
const registrationController = require("../controllers/registrationController");
const { verifyToken, requireRole } = require("../middleware/auth");

router.get("/", verifyToken, registrationController.getAllRegistrations);
router.post("/", verifyToken, requireRole("ADMIN", "STUDENT"), registrationController.createRegistration);
router.get("/student/:studentId", verifyToken, registrationController.getRegistrationsByStudent);
router.get("/offering/:offeringId", verifyToken, requireRole("ADMIN", "FACULTY"), registrationController.getRegistrationsByOffering);
router.patch("/:id/status", verifyToken, requireRole("ADMIN"), registrationController.updateRegistrationStatus);
router.patch("/:id/marks", verifyToken, requireRole("ADMIN", "FACULTY"), registrationController.updateRegistrationMarks);
router.delete("/:id", verifyToken, requireRole("ADMIN", "STUDENT"), registrationController.deleteRegistration);

module.exports = router;
