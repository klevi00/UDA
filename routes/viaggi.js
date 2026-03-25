const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/viaggi");
const auth     = require("../middleware/token");
const rbac     = require("../middleware/rbacMiddleware");
const validate = require("../middleware/validate");

router.get("/search", auth, rbac.checkPermission("search_viaggi"),       ctrl.searchViaggi);
router.get("/mine",   auth, rbac.checkPermission("read_own_viaggi"),      ctrl.getMyViaggi);
router.get("/:id",    auth, rbac.checkPermission("read_viaggio"),         ctrl.getViaggioById);
router.post("/",      auth, rbac.checkPermission("create_viaggio"),
    validate(["citta_partenza","citta_destinazione","data_ora_partenza","costo","tempo"]),
    ctrl.createViaggio);
router.put("/:id",    auth, rbac.checkPermission("update_own_viaggio"),   ctrl.updateViaggio);
router.delete("/:id", auth, rbac.checkPermission("delete_own_viaggio"),   ctrl.deleteViaggio);

module.exports = router;
