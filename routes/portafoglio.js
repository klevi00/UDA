const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/portafoglio");
const auth     = require("../middleware/token");
const rbac     = require("../middleware/rbacMiddleware");
const validate = require("../middleware/validate");

router.get("/me",       auth, rbac.checkPermission("read_portafoglio"),    ctrl.getMyWallet);
router.post("/ricarica", auth, rbac.checkPermission("ricarica_portafoglio"),
    validate(["importo"]), ctrl.topUp);

module.exports = router;
