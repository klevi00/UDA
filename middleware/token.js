const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
    const header = req.headers.authorization;
    if (!header) return res.status(403).json({ status: false, code: 403, message: "Token mancante" });

    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token)
        return res.status(403).json({ status: false, code: 403, message: "Formato autorizzazione non valido" });

    jwt.verify(token, process.env.JWT_SECRET, (err, data) => {
        if (err) return res.status(403).json({ status: false, code: 403, message: "Token non valido o scaduto" });
        req.authData = data;
        next();
    });
};

module.exports = verifyToken;
