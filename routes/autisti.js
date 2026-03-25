const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/autisti");
const auth     = require("../middleware/token");
const rbac     = require("../middleware/rbacMiddleware");
const validate = require("../middleware/validate");
const upload   = require("../config/upload");

router.get("/",     auth, rbac.checkPermission("read_all_users"),    ctrl.getAutisti);
router.get("/me",   auth, rbac.checkPermission("read_current_user"), ctrl.getCurrentAutista);
router.get("/:id",  auth, rbac.checkPermission("read_user_by_id"),   ctrl.getAutistaById);
router.post("/",    upload.single("fotografia"),
    validate(["nome","cognome","data_nascita","numero_patente","scadenza_patente",
              "casa_automobilistica","modello","targa","anno_immatricolazione",
              "numero_telefono","email","password"]),
    ctrl.createAutista);
router.put("/me",   auth, rbac.checkPermission("update_own_profile"), upload.single("fotografia"), ctrl.updateAutista);
router.delete("/:id", auth, rbac.checkPermission("delete_user"), ctrl.deleteAutista);

module.exports = router;
