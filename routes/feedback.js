const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/feedback");
const auth     = require("../middleware/token");
const rbac     = require("../middleware/rbacMiddleware");
const validate = require("../middleware/validate");

router.get("/eligible",                   auth, rbac.checkPermission("read_eligible_feedback"),      ctrl.getEligibleTargets);
router.get("/me",                         auth, rbac.checkPermission("read_my_feedback"),              ctrl.getMyFeedback);
router.get("/autista/:idAutista",          auth, rbac.checkPermission("read_feedback"),               ctrl.getFeedbackAutista);
router.get("/passeggero/:idPasseggero",    auth, rbac.checkPermission("read_feedback"),               ctrl.getFeedbackPasseggero);
router.post("/autista",                    auth, rbac.checkPermission("create_feedback_autista"),
    validate(["id_autista","valutazione","giudizio"]),    ctrl.createFeedbackAutista);
router.post("/passeggero",                 auth, rbac.checkPermission("create_feedback_passeggero"),
    validate(["id_passeggero","valutazione","giudizio"]), ctrl.createFeedbackPasseggero);
router.delete("/:tipo/:id",                auth, rbac.checkPermission("delete_feedback"),             ctrl.deleteFeedback);

module.exports = router;
