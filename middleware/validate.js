const ResponseClass = require("../response");

function validate(fields = []) {
    return (req, res, next) => {
        const missing = fields.filter(f => req.body[f] === undefined || req.body[f] === null || req.body[f] === "");
        if (missing.length > 0) {
            const r = new ResponseClass();
            r.code    = 400;
            r.message = `Campi obbligatori mancanti: ${missing.join(", ")}`;
            return res.status(400).json(r);
        }
        next();
    };
}

module.exports = validate;
