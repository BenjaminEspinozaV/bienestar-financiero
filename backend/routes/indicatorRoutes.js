const express = require("express");
const router = express.Router();

const {
    getFinancialIndicators
} = require("../controllers/indicatorController");

router.get("/", getFinancialIndicators);

module.exports = router;