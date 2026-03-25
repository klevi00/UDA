const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/lifecycle");
const auth     = require("../middleware/token");
const rbac     = require("../middleware/rbacMiddleware");
const validate = require("../middleware/validate");

router.patch("/:idViaggio/status",    auth, rbac.checkPermission("manage_lifecycle"), validate(["status"]), ctrl.updateLifecycle);
router.post("/:idViaggio/waitlist",   auth, rbac.checkPermission("join_waitlist"),    ctrl.joinWaitlist);
router.get("/:idViaggio/waitlist/me", auth, rbac.checkPermission("join_waitlist"),    ctrl.getWaitlistStatus);

module.exports = router;
