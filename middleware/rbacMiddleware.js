const Permissions  = require("../models/permissions");
const ResponseClass = require("../response");

const perms = new Permissions();

exports.checkPermission = (required) => (req, res, next) => {
    const role = req.authData?.role || "anonymous";
    if (perms.getPermissionsByRoleName(role).includes(required)) return next();
    const r = new ResponseClass();
    r.code    = 403;
    r.message = `Accesso negato: permesso "${required}" mancante per ruolo "${role}"`;
    return res.status(403).json(r);
};
