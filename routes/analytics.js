const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/analytics");
const auth    = require("../middleware/token");
const rbac    = require("../middleware/rbacMiddleware");

router.get("/overview",    auth, rbac.checkPermission("read_analytics"),    ctrl.getOverview);
router.get("/my-stats",    auth, rbac.checkPermission("read_my_stats"),     ctrl.getMyStats);
router.get("/storia-pdf",  auth, rbac.checkPermission("download_storico"),  ctrl.getStoricoPDF);

module.exports = router;
