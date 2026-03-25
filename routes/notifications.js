const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/notifications");
const auth     = require("../middleware/token");
const rbac     = require("../middleware/rbacMiddleware");
const validate = require("../middleware/validate");

router.get("/mine",       auth, rbac.checkPermission("read_notifications"),   ctrl.listMine);
router.patch("/read-all", auth, rbac.checkPermission("read_notifications"),   ctrl.markAllRead);
router.post("/",          auth, rbac.checkPermission("create_notifications"),
    validate(["userId","role","title","body"]), ctrl.create);
router.patch("/:id/read", auth, ctrl.markRead);

module.exports = router;
