const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/login");
const validate = require("../middleware/validate");

router.post("/", validate(["email","password","role"]), ctrl.login);

module.exports = router;
