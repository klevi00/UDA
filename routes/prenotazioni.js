const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/prenotazioni");
const auth     = require("../middleware/token");
const rbac     = require("../middleware/rbacMiddleware");
const validate = require("../middleware/validate");

router.get("/mine",                                          auth, rbac.checkPermission("read_own_prenotazioni"),    ctrl.getMyPrenotazioni);
router.get("/viaggio/:idViaggio",                            auth, rbac.checkPermission("read_prenotazioni_viaggio"), ctrl.getPrenotazioniViaggio);
router.post("/",                                             auth, rbac.checkPermission("create_prenotazione"), validate(["id_viaggio"]), ctrl.createPrenotazione);
router.patch("/viaggio/:idViaggio/passeggero/:idPasseggero", auth, rbac.checkPermission("update_stato_prenotazione"), validate(["stato"]), ctrl.updateStatoPrenotazione);
router.delete("/:idViaggio",                                 auth, rbac.checkPermission("delete_own_prenotazione"),   ctrl.deletePrenotazione);

module.exports = router;
