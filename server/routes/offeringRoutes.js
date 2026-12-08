const express = require("express");
const router = express.Router();
const offeringController = require("../controllers/offeringController");
const { verifyToken, requireRole } = require("../middleware/auth");

router.get("/", verifyToken, offeringController.getAllOfferings);
router.get("/:id", verifyToken, offeringController.getOfferingById);
router.post("/", verifyToken, requireRole("ADMIN"), offeringController.createOffering);
router.put("/:id", verifyToken, requireRole("ADMIN"), offeringController.updateOffering);
router.delete("/:id", verifyToken, requireRole("ADMIN"), offeringController.deleteOffering);

module.exports = router;
