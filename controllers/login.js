const pool          = require("../db");
const ResponseClass = require("../response");
const bcrypt        = require("bcryptjs");
const jwt           = require("jsonwebtoken");

exports.login = async (req, res) => {
    const r = new ResponseClass();
    const { email, password, role } = req.body;

    if (!["Autista", "Passeggero", "Admin"].includes(role)) {
        r.code    = 400;
        r.message = "Ruolo non valido. Valori accettati: Autista, Passeggero, Admin";
        return res.status(400).json(r);
    }

    const table = role === "Autista" ? "autisti" : role === "Passeggero" ? "passeggeri" : "admins";
    try {
        const result = await pool.query(`SELECT * FROM blablacar.${table} WHERE email = $1`, [email]);
        if (result.rowCount === 0) {
            r.code    = 404;
            r.message = "Utente non trovato";
            return res.status(404).json(r);
        }
        const user = result.rows[0];
        const valid = await bcrypt.compare(password, user.password);
        if (!valid) {
            r.code    = 401;
            r.message = "Credenziali non valide";
            return res.status(401).json(r);
        }
        const token = jwt.sign(
            { id: user.id, email: user.email, nome: user.nome, cognome: user.cognome, role },
            process.env.JWT_SECRET,
            { expiresIn: "24h" }
        );
        res.status(200).json({ status: true, code: 200, message: "Login effettuato", token });
    } catch (err) {
        r.code    = 500;
        r.message = err.message;
        res.status(500).json(r);
    }
};
