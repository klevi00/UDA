const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/passeggeri");
const auth     = require("../middleware/token");
const rbac     = require("../middleware/rbacMiddleware");
const validate = require("../middleware/validate");

router.get("/",     auth, rbac.checkPermission("read_all_users"),    ctrl.getPasseggeri);
router.get("/me",   auth, rbac.checkPermission("read_current_user"), ctrl.getCurrentPasseggero);
router.get("/:id",  auth, rbac.checkPermission("read_user_by_id"),   ctrl.getPasseggeroById);
router.post("/",    validate(["nome","cognome","numero_serie_carta_identita","numero_telefono","email","password"]), ctrl.createPasseggero);
router.put("/me",   auth, rbac.checkPermission("update_own_profile"), ctrl.updatePasseggero);
router.delete("/:id", auth, rbac.checkPermission("delete_user"), ctrl.deletePasseggero);

module.exports = router;
