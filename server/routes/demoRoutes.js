const express = require("express");
const router = express.Router();
const demoController = require("../controllers/demoController");

// Public or authenticated endpoints for DBMS demonstration page
router.get("/summary", demoController.getSummary);
router.get("/indexes", demoController.getIndexes);
router.get("/aggregations", demoController.getAggregations);

module.exports = router;
