const pool          = require("../db");
const ResponseClass = require("../response");
const Viaggio       = require("../models/viaggio");

exports.searchViaggi = async (req, res) => {
    const r = new ResponseClass();
    const {
        citta_partenza, citta_destinazione, data,
        costo_max, durata_max, min_posti, rating_min,
        sort_by = "data",
        page = 1, limit = 20
    } = req.query;

    const ORDER_MAP = { data: "v.data_ora_partenza ASC", prezzo: "v.costo ASC", rating: "media_valutazione DESC" };
    const orderClause = ORDER_MAP[sort_by] || ORDER_MAP.data;

    try {
        let q = `
            SELECT v.*,
                   a.nome AS autista_nome, a.cognome AS autista_cognome,
                   a.fotografia, a.accettazione_automatica,
                   COALESCE(AVG(fa.valutazione), 0)    AS media_valutazione,
                   COUNT(DISTINCT fa.id)::int           AS numero_recensioni,
                   COUNT(DISTINCT p.id_passeggero)::int AS passeggeri_accettati
            FROM blablacar.viaggi v
            JOIN blablacar.autisti a ON v.id_autista = a.id
            LEFT JOIN blablacar.feedback_autista fa ON fa.id_autista = a.id
            LEFT JOIN blablacar.prenotazioni p ON p.id_viaggio = v.id AND p.stato = 'accettata'
            WHERE v.pieno = false AND v.data_ora_partenza > NOW()
              AND v.stato_corsa IN ('scheduled','boarding')
        `;
        const params = []; let idx = 1;
        if (citta_partenza)     { q += ` AND LOWER(v.citta_partenza)     LIKE LOWER($${idx++})`;  params.push(`%${citta_partenza}%`); }
        if (citta_destinazione) { q += ` AND LOWER(v.citta_destinazione) LIKE LOWER($${idx++})`; params.push(`%${citta_destinazione}%`); }
        if (data)               { q += ` AND DATE(v.data_ora_partenza) = $${idx++}`;              params.push(data); }
        if (costo_max)          { q += ` AND v.costo <= $${idx++}`;                               params.push(Number(costo_max)); }
        if (durata_max)         { q += ` AND v.tempo <= $${idx++}`;                               params.push(Number(durata_max)); }
        if (min_posti)          { q += ` AND (v.max_passeggeri - COALESCE((SELECT COUNT(*) FROM blablacar.prenotazioni pp WHERE pp.id_viaggio=v.id AND pp.stato='accettata'),0)) >= $${idx++}`; params.push(Number(min_posti)); }
        q += ` GROUP BY v.id, a.nome, a.cognome, a.fotografia, a.accettazione_automatica`;
        if (rating_min)         { q += ` HAVING COALESCE(AVG(fa.valutazione),0) >= $${idx++}`;   params.push(Number(rating_min)); }
        q += ` ORDER BY ${orderClause} LIMIT $${idx++} OFFSET $${idx++}`;
        params.push(Number(limit), (Number(page) - 1) * Number(limit));

        const result = await pool.query(q, params);
        r.status = true; r.code = 200; r.message = `Trovati ${result.rowCount} viaggi`;
        r.data = result.rows.map(row => Viaggio.fromDatabaseRow(row).toJSON());
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.getViaggioById = async (req, res) => {
    const r  = new ResponseClass();
    const id = parseInt(req.params.id);
    try {
        const result = await pool.query(`
            SELECT v.*,
                   a.nome AS autista_nome, a.cognome AS autista_cognome,
                   a.fotografia, a.numero_telefono AS autista_telefono,
                   a.casa_automobilistica, a.modello, a.targa,
                   COALESCE(AVG(fa.valutazione), 0) AS media_valutazione,
                   COUNT(DISTINCT fa.id)::int        AS numero_recensioni,
                   COUNT(DISTINCT p.id_passeggero)::int AS passeggeri_accettati
            FROM blablacar.viaggi v
            JOIN blablacar.autisti a ON v.id_autista = a.id
            LEFT JOIN blablacar.feedback_autista fa ON fa.id_autista = a.id
            LEFT JOIN blablacar.prenotazioni p ON p.id_viaggio = v.id AND p.stato = 'accettata'
            WHERE v.id = $1
            GROUP BY v.id, a.nome, a.cognome, a.fotografia, a.numero_telefono,
                     a.casa_automobilistica, a.modello, a.targa`, [id]);
        if (result.rowCount === 0) { r.code = 404; r.message = "Viaggio non trovato"; }
        else { r.status = true; r.code = 200; r.message = "Success"; r.data = Viaggio.fromDatabaseRow(result.rows[0]).toJSON(); }
        res.status(r.code).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.getMyViaggi = async (req, res) => {
    const r         = new ResponseClass();
    const idAutista = req.authData.id;
    const { page = 1, limit = 20 } = req.query;
    try {
        const result = await pool.query(`
            SELECT v.*, COUNT(p.id_passeggero)::int AS passeggeri_accettati
            FROM blablacar.viaggi v
            LEFT JOIN blablacar.prenotazioni p ON p.id_viaggio = v.id AND p.stato = 'accettata'
            WHERE v.id_autista = $1
            GROUP BY v.id
            ORDER BY v.data_ora_partenza DESC
            LIMIT $2 OFFSET $3`,
            [idAutista, Number(limit), (Number(page) - 1) * Number(limit)]);
        r.status = true; r.code = 200; r.message = `Trovati ${result.rowCount} viaggi`;
        r.data = result.rows.map(row => Viaggio.fromDatabaseRow(row).toJSON());
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.createViaggio = async (req, res) => {
    const r         = new ResponseClass();
    const idAutista = req.authData.id;
    const { citta_partenza, citta_destinazione, data_ora_partenza, costo, tempo, max_passeggeri = 4 } = req.body;
    try {
        if (Number(max_passeggeri) < 1 || Number(max_passeggeri) > 8) {
            r.code = 400; r.message = "max_passeggeri deve essere tra 1 e 8"; return res.status(400).json(r);
        }
        const result = await pool.query(
            "INSERT INTO blablacar.viaggi (citta_partenza,citta_destinazione,data_ora_partenza,costo,tempo,id_autista,max_passeggeri) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id",
            [citta_partenza, citta_destinazione, data_ora_partenza, costo, tempo, idAutista, max_passeggeri]);
        r.status = true; r.code = 201; r.message = "Viaggio creato"; r.data = { id: result.rows[0].id };
        res.status(201).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.updateViaggio = async (req, res) => {
    const r         = new ResponseClass();
    const id        = parseInt(req.params.id);
    const idAutista = req.authData.id;
    const { citta_partenza, citta_destinazione, data_ora_partenza, costo, tempo, max_passeggeri, pieno } = req.body;
    try {
        const check = await pool.query("SELECT id_autista FROM blablacar.viaggi WHERE id=$1", [id]);
        if (check.rowCount === 0)                      { r.code = 404; r.message = "Viaggio non trovato"; return res.status(404).json(r); }
        if (check.rows[0].id_autista !== idAutista)    { r.code = 403; r.message = "Accesso negato"; return res.status(403).json(r); }
        await pool.query(
            "UPDATE blablacar.viaggi SET citta_partenza=$1,citta_destinazione=$2,data_ora_partenza=$3,costo=$4,tempo=$5,max_passeggeri=$6,pieno=$7 WHERE id=$8",
            [citta_partenza, citta_destinazione, data_ora_partenza, costo, tempo, max_passeggeri ?? 4, pieno ?? false, id]);
        r.status = true; r.code = 200; r.message = "Viaggio aggiornato";
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.deleteViaggio = async (req, res) => {
    const r         = new ResponseClass();
    const id        = parseInt(req.params.id);
    const idAutista = req.authData.id;
    const role      = req.authData.role;
    const client    = await pool.connect();
    try {
        await client.query("BEGIN");
        const check = await client.query("SELECT id_autista FROM blablacar.viaggi WHERE id=$1", [id]);
        if (check.rowCount === 0)                                  { await client.query("ROLLBACK"); r.code = 404; r.message = "Viaggio non trovato"; return res.status(404).json(r); }
        if (role !== "Admin" && check.rows[0].id_autista !== idAutista) { await client.query("ROLLBACK"); r.code = 403; r.message = "Accesso negato"; return res.status(403).json(r); }
        await client.query("DELETE FROM blablacar.waitlist     WHERE id_viaggio=$1", [id]);
        await client.query("DELETE FROM blablacar.prenotazioni WHERE id_viaggio=$1", [id]);
        await client.query("DELETE FROM blablacar.viaggi       WHERE id=$1",         [id]);
        await client.query("COMMIT");
        r.status = true; r.code = 200; r.message = "Viaggio eliminato";
        res.status(200).json(r);
    } catch (err) {
        await client.query("ROLLBACK");
        r.message = err.message; res.status(500).json(r);
    } finally { client.release(); }
};
