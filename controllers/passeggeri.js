const pool          = require("../db");
const ResponseClass = require("../response");
const bcrypt        = require("bcryptjs");
const Passeggero    = require("../models/passeggero");

exports.getPasseggeri = async (req, res) => {
    const r = new ResponseClass();
    try {
        const result = await pool.query("SELECT id,nome,cognome,numero_telefono,email,role FROM blablacar.passeggeri ORDER BY id");
        r.status = true; r.code = 200; r.message = "Success";
        r.data = result.rows.map(row => Passeggero.fromDatabaseRow(row).toJSON());
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.getPasseggeroById = async (req, res) => {
    const r  = new ResponseClass();
    const id = parseInt(req.params.id);
    try {
        const result = await pool.query(
            "SELECT id,nome,cognome,numero_telefono,email,role FROM blablacar.passeggeri WHERE id=$1", [id]);
        if (result.rowCount === 0) { r.code = 404; r.message = "Passeggero non trovato"; }
        else { r.status = true; r.code = 200; r.message = "Success"; r.data = Passeggero.fromDatabaseRow(result.rows[0]).toJSON(); }
        res.status(r.code).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.getCurrentPasseggero = async (req, res) => {
    const r  = new ResponseClass();
    const id = req.authData.id;
    try {
        const result = await pool.query("SELECT * FROM blablacar.passeggeri WHERE id=$1", [id]);
        if (result.rowCount === 0) { r.code = 404; r.message = "Passeggero non trovato"; }
        else { r.status = true; r.code = 200; r.message = "Success"; r.data = Passeggero.fromDatabaseRow(result.rows[0]).toJSON(); }
        res.status(r.code).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.createPasseggero = async (req, res) => {
    const r = new ResponseClass();
    const { nome, cognome, numero_serie_carta_identita, numero_telefono, email, password } = req.body;
    try {
        const hash = await bcrypt.hash(password, 12);
        const result = await pool.query(
            "INSERT INTO blablacar.passeggeri (nome,cognome,numero_serie_carta_identita,numero_telefono,email,password) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",
            [nome, cognome, numero_serie_carta_identita, numero_telefono, email, hash]);
        r.status = true; r.code = 201; r.message = "Passeggero registrato";
        r.data = { id: result.rows[0].id };
        res.status(201).json(r);
    } catch (err) {
        r.code    = err.code === "23505" ? 409 : 500;
        r.message = err.code === "23505" ? "Email o carta identità già registrata" : err.message;
        res.status(r.code).json(r);
    }
};

exports.updatePasseggero = async (req, res) => {
    const r  = new ResponseClass();
    const id = req.authData.id;
    const { numero_telefono } = req.body;
    if (!numero_telefono) { r.code = 400; r.message = "Nessun campo da aggiornare"; return res.status(400).json(r); }
    try {
        await pool.query("UPDATE blablacar.passeggeri SET numero_telefono=$1 WHERE id=$2", [numero_telefono, id]);
        r.status = true; r.code = 200; r.message = "Profilo aggiornato";
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.deletePasseggero = async (req, res) => {
    const r  = new ResponseClass();
    const id = parseInt(req.params.id);
    try {
        const result = await pool.query("DELETE FROM blablacar.passeggeri WHERE id=$1", [id]);
        if (result.rowCount === 0) { r.code = 404; r.message = "Passeggero non trovato"; }
        else { r.status = true; r.code = 200; r.message = "Passeggero eliminato"; }
        res.status(r.code).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};
