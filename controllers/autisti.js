const pool          = require("../db");
const ResponseClass = require("../response");
const bcrypt        = require("bcryptjs");
const Autista       = require("../models/autista");

const SELECT_PUBLIC = "id, nome, cognome, casa_automobilistica, modello, targa, numero_telefono, email, fotografia, role";

exports.getAutisti = async (req, res) => {
    const r = new ResponseClass();
    try {
        const result = await pool.query(`SELECT ${SELECT_PUBLIC} FROM blablacar.autisti ORDER BY id`);
        r.status = true; r.code = 200; r.message = "Success";
        r.data = result.rows.map(row => Autista.fromDatabaseRow(row).toJSON());
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.getAutistaById = async (req, res) => {
    const r  = new ResponseClass();
    const id = parseInt(req.params.id);
    try {
        const result = await pool.query(
            `SELECT ${SELECT_PUBLIC}, anno_immatricolazione FROM blablacar.autisti WHERE id = $1`, [id]);
        if (result.rowCount === 0) { r.code = 404; r.message = "Autista non trovato"; }
        else { r.status = true; r.code = 200; r.message = "Success"; r.data = Autista.fromDatabaseRow(result.rows[0]).toJSON(); }
        res.status(r.code).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.getCurrentAutista = async (req, res) => {
    const r  = new ResponseClass();
    const id = req.authData.id;
    try {
        const result = await pool.query(
            `SELECT ${SELECT_PUBLIC}, data_nascita, numero_patente, scadenza_patente, anno_immatricolazione, accettazione_automatica
             FROM blablacar.autisti WHERE id = $1`, [id]);
        if (result.rowCount === 0) { r.code = 404; r.message = "Autista non trovato"; }
        else { r.status = true; r.code = 200; r.message = "Success"; r.data = Autista.fromDatabaseRow(result.rows[0]).toJSON(); }
        res.status(r.code).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.createAutista = async (req, res) => {
    const r = new ResponseClass();
    const { nome, cognome, data_nascita, numero_patente, scadenza_patente,
            casa_automobilistica, modello, targa, anno_immatricolazione,
            numero_telefono, email, password } = req.body;
    const fotografia = req.file ? req.file.filename : "";
    try {
        const hash = await bcrypt.hash(password, 12);
        const result = await pool.query(
            `INSERT INTO blablacar.autisti
             (nome,cognome,data_nascita,numero_patente,scadenza_patente,casa_automobilistica,
              modello,targa,anno_immatricolazione,numero_telefono,email,password,fotografia)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
            [nome, cognome, data_nascita, numero_patente, scadenza_patente,
             casa_automobilistica, modello, targa, anno_immatricolazione,
             numero_telefono, email, hash, fotografia]);
        r.status = true; r.code = 201; r.message = "Autista registrato";
        r.data = { id: result.rows[0].id };
        res.status(201).json(r);
    } catch (err) {
        r.code    = err.code === "23505" ? 409 : 500;
        r.message = err.code === "23505" ? "Email o targa già registrata" : err.message;
        res.status(r.code).json(r);
    }
};

exports.updateAutista = async (req, res) => {
    const r  = new ResponseClass();
    const id = req.authData.id;
    const { numero_telefono, casa_automobilistica, modello, targa, anno_immatricolazione, accettazione_automatica } = req.body;
    const fotografia = req.file ? req.file.filename : undefined;
    try {
        const fields = []; const params = [];
        if (numero_telefono)                       { fields.push(`numero_telefono=$${params.push(numero_telefono)}`); }
        if (casa_automobilistica)                  { fields.push(`casa_automobilistica=$${params.push(casa_automobilistica)}`); }
        if (modello)                               { fields.push(`modello=$${params.push(modello)}`); }
        if (targa)                                 { fields.push(`targa=$${params.push(targa)}`); }
        if (anno_immatricolazione)                 { fields.push(`anno_immatricolazione=$${params.push(anno_immatricolazione)}`); }
        if (fotografia)                            { fields.push(`fotografia=$${params.push(fotografia)}`); }
        if (accettazione_automatica !== undefined) { fields.push(`accettazione_automatica=$${params.push(accettazione_automatica === true || accettazione_automatica === "true")}`); }
        if (fields.length === 0)                   { r.code = 400; r.message = "Nessun campo da aggiornare"; return res.status(400).json(r); }
        params.push(id);
        await pool.query(`UPDATE blablacar.autisti SET ${fields.join(",")} WHERE id=$${params.length}`, params);
        r.status = true; r.code = 200; r.message = "Profilo aggiornato";
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.deleteAutista = async (req, res) => {
    const r  = new ResponseClass();
    const id = parseInt(req.params.id);
    try {
        const result = await pool.query("DELETE FROM blablacar.autisti WHERE id=$1", [id]);
        if (result.rowCount === 0) { r.code = 404; r.message = "Autista non trovato"; }
        else { r.status = true; r.code = 200; r.message = "Autista eliminato"; }
        res.status(r.code).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};
