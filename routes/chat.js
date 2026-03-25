const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/chat");
const auth     = require("../middleware/token");
const rbac     = require("../middleware/rbacMiddleware");
const validate = require("../middleware/validate");

router.get("/miei-viaggi",       auth, rbac.checkPermission("read_chat"),  ctrl.getMieiViaggChat);
router.get("/:idViaggio",        auth, rbac.checkPermission("read_chat"),  ctrl.getMessages);
router.post("/:idViaggio",       auth, rbac.checkPermission("write_chat"),
    validate(["testo"]),         ctrl.sendMessage);

module.exports = router;
