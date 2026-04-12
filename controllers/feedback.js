const pool          = require("../db");
const ResponseClass = require("../response");
const Feedback      = require("../models/feedback");
const { pushNotification } = require("./notifications");

// ── Feedback autista (da passeggero) ────────────────────────────────────────
exports.createFeedbackAutista = async (req, res) => {
    const r           = new ResponseClass();
    const idPasseggero = req.authData.id;
    const { id_autista, valutazione, giudizio } = req.body;
    if (valutazione < 1 || valutazione > 5) {
        r.code = 400; r.message = "La valutazione deve essere tra 1 e 5"; return res.status(400).json(r);
    }
    try {
        // Verifica: devono aver viaggiato insieme (viaggio completato o partito)
        const check = await pool.query(`
            SELECT 1 FROM blablacar.prenotazioni p
            JOIN blablacar.viaggi v ON p.id_viaggio = v.id
            WHERE p.id_passeggero = $1 AND v.id_autista = $2
              AND p.stato = 'accettata'
              AND (v.stato_corsa = 'completed' OR v.data_ora_partenza < NOW())
            LIMIT 1`, [idPasseggero, id_autista]);
        if (check.rowCount === 0) {
            r.code = 403; r.message = "Puoi lasciare un feedback solo dopo aver viaggiato con questo autista";
            return res.status(403).json(r);
        }
        // Duplicato?
        const dup = await pool.query(
            "SELECT 1 FROM blablacar.feedback_autista WHERE id_passeggero=$1 AND id_autista=$2",
            [idPasseggero, id_autista]);
        if (dup.rowCount > 0) {
            r.code = 409; r.message = "Hai già lasciato un feedback per questo autista";
            return res.status(409).json(r);
        }
        await pool.query(
            "INSERT INTO blablacar.feedback_autista (id_autista,id_passeggero,valutazione,giudizio) VALUES ($1,$2,$3,$4)",
            [id_autista, idPasseggero, valutazione, giudizio]);
        await pushNotification(pool, id_autista, "Autista", "Nuovo feedback ricevuto", `Hai ricevuto una valutazione di ${valutazione}/5`, "/app/feedback");
        r.status = true; r.code = 201; r.message = "Feedback salvato";
        res.status(201).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

// ── Feedback passeggero (da autista) ────────────────────────────────────────
exports.createFeedbackPasseggero = async (req, res) => {
    const r         = new ResponseClass();
    const idAutista = req.authData.id;
    const { id_passeggero, valutazione, giudizio } = req.body;
    if (valutazione < 1 || valutazione > 5) {
        r.code = 400; r.message = "La valutazione deve essere tra 1 e 5"; return res.status(400).json(r);
    }
    try {
        const check = await pool.query(`
            SELECT 1 FROM blablacar.prenotazioni p
            JOIN blablacar.viaggi v ON p.id_viaggio = v.id
            WHERE p.id_passeggero = $1 AND v.id_autista = $2
              AND p.stato = 'accettata'
              AND (v.stato_corsa = 'completed' OR v.data_ora_partenza < NOW())
            LIMIT 1`, [id_passeggero, idAutista]);
        if (check.rowCount === 0) {
            r.code = 403; r.message = "Puoi lasciare un feedback solo per passeggeri che hanno viaggiato con te";
            return res.status(403).json(r);
        }
        const dup = await pool.query(
            "SELECT 1 FROM blablacar.feedback_passeggero WHERE id_autista=$1 AND id_passeggero=$2",
            [idAutista, id_passeggero]);
        if (dup.rowCount > 0) {
            r.code = 409; r.message = "Hai già lasciato un feedback per questo passeggero";
            return res.status(409).json(r);
        }
        await pool.query(
            "INSERT INTO blablacar.feedback_passeggero (id_autista,id_passeggero,valutazione,giudizio) VALUES ($1,$2,$3,$4)",
            [idAutista, id_passeggero, valutazione, giudizio]);
        await pushNotification(pool, id_passeggero, "Passeggero", "Nuovo feedback ricevuto", `Hai ricevuto una valutazione di ${valutazione}/5`, "/app/feedback");
        r.status = true; r.code = 201; r.message = "Feedback salvato";
        res.status(201).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

// ── Leggi feedback su un autista ────────────────────────────────────────────
exports.getFeedbackAutista = async (req, res) => {
    const r         = new ResponseClass();
    const idAutista = parseInt(req.params.idAutista);
    try {
        const list = await pool.query(`
            SELECT fa.id, fa.valutazione, fa.giudizio, fa.created_at,
                   p.nome AS passeggero_nome, p.cognome AS passeggero_cognome
            FROM blablacar.feedback_autista fa
            JOIN blablacar.passeggeri p ON fa.id_passeggero = p.id
            WHERE fa.id_autista = $1 ORDER BY fa.created_at DESC`, [idAutista]);
        const avg = await pool.query(
            "SELECT COALESCE(AVG(valutazione),0) AS media, COUNT(*)::int AS totale FROM blablacar.feedback_autista WHERE id_autista=$1",
            [idAutista]);
        r.status = true; r.code = 200; r.message = "Success";
        r.data = {
            media: parseFloat(avg.rows[0].media).toFixed(1),
            totale: avg.rows[0].totale,
            feedback: list.rows.map(row => Feedback.fromDatabaseRow(row).toJSON())
        };
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

// ── Leggi feedback su un passeggero ─────────────────────────────────────────
exports.getFeedbackPasseggero = async (req, res) => {
    const r           = new ResponseClass();
    const idPasseggero = parseInt(req.params.idPasseggero);
    try {
        const list = await pool.query(`
            SELECT fp.id, fp.valutazione, fp.giudizio, fp.created_at,
                   a.nome AS autista_nome, a.cognome AS autista_cognome
            FROM blablacar.feedback_passeggero fp
            JOIN blablacar.autisti a ON fp.id_autista = a.id
            WHERE fp.id_passeggero = $1 ORDER BY fp.created_at DESC`, [idPasseggero]);
        const avg = await pool.query(
            "SELECT COALESCE(AVG(valutazione),0) AS media, COUNT(*)::int AS totale FROM blablacar.feedback_passeggero WHERE id_passeggero=$1",
            [idPasseggero]);
        r.status = true; r.code = 200; r.message = "Success";
        r.data = {
            media: parseFloat(avg.rows[0].media).toFixed(1),
            totale: avg.rows[0].totale,
            feedback: list.rows.map(row => Feedback.fromDatabaseRow(row).toJSON())
        };
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

// ── Persone da valutare (viaggi completati senza feedback) ──────────────────
exports.getEligibleTargets = async (req, res) => {
    const r    = new ResponseClass();
    const user = req.authData;
    try {
        let rows;
        if (user.role === "Passeggero") {
            // Autisti con cui ho viaggiato che non ho ancora valutato
            const result = await pool.query(`
                SELECT DISTINCT a.id, a.nome, a.cognome, a.fotografia,
                       v.id AS id_viaggio, v.citta_partenza, v.citta_destinazione, v.data_ora_partenza
                FROM blablacar.prenotazioni p
                JOIN blablacar.viaggi v ON p.id_viaggio = v.id
                JOIN blablacar.autisti a ON v.id_autista = a.id
                WHERE p.id_passeggero = $1
                  AND p.stato = 'accettata'
                  AND (v.stato_corsa = 'completed' OR v.data_ora_partenza < NOW())
                  AND NOT EXISTS (
                      SELECT 1 FROM blablacar.feedback_autista fa
                      WHERE fa.id_passeggero = $1 AND fa.id_autista = a.id
                  )
                ORDER BY v.data_ora_partenza DESC`, [user.id]);
            rows = result.rows.map(r => ({
                id: r.id, nome: r.nome, cognome: r.cognome, fotografia: r.fotografia,
                idViaggio: r.id_viaggio, cittaPartenza: r.citta_partenza,
                cittaDestinazione: r.citta_destinazione, dataOraPartenza: r.data_ora_partenza,
                tipo: "autista"
            }));
        } else {
            // Passeggeri che hanno viaggiato con me e non ho ancora valutato
            const result = await pool.query(`
                SELECT DISTINCT pas.id, pas.nome, pas.cognome,
                       v.id AS id_viaggio, v.citta_partenza, v.citta_destinazione, v.data_ora_partenza
                FROM blablacar.prenotazioni p
                JOIN blablacar.viaggi v ON p.id_viaggio = v.id
                JOIN blablacar.passeggeri pas ON p.id_passeggero = pas.id
                WHERE v.id_autista = $1
                  AND p.stato = 'accettata'
                  AND (v.stato_corsa = 'completed' OR v.data_ora_partenza < NOW())
                  AND NOT EXISTS (
                      SELECT 1 FROM blablacar.feedback_passeggero fp
                      WHERE fp.id_autista = $1 AND fp.id_passeggero = pas.id
                  )
                ORDER BY v.data_ora_partenza DESC`, [user.id]);
            rows = result.rows.map(r => ({
                id: r.id, nome: r.nome, cognome: r.cognome, fotografia: null,
                idViaggio: r.id_viaggio, cittaPartenza: r.citta_partenza,
                cittaDestinazione: r.citta_destinazione, dataOraPartenza: r.data_ora_partenza,
                tipo: "passeggero"
            }));
        }
        r.status = true; r.code = 200; r.message = "Success"; r.data = rows;
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

// ── I miei feedback ricevuti ─────────────────────────────────────────────────
exports.getMyFeedback = async (req, res) => {
    const r    = new ResponseClass();
    const user = req.authData;
    try {
        let list, avg;
        if (user.role === "Autista") {
            list = await pool.query(`
                SELECT fa.id, fa.valutazione, fa.giudizio, fa.created_at,
                       p.nome AS passeggero_nome, p.cognome AS passeggero_cognome
                FROM blablacar.feedback_autista fa
                JOIN blablacar.passeggeri p ON fa.id_passeggero = p.id
                WHERE fa.id_autista = $1 ORDER BY fa.created_at DESC`, [user.id]);
            avg = await pool.query(
                "SELECT COALESCE(AVG(valutazione),0) AS media, COUNT(*)::int AS totale FROM blablacar.feedback_autista WHERE id_autista=$1",
                [user.id]);
        } else {
            list = await pool.query(`
                SELECT fp.id, fp.valutazione, fp.giudizio, fp.created_at,
                       a.nome AS autista_nome, a.cognome AS autista_cognome
                FROM blablacar.feedback_passeggero fp
                JOIN blablacar.autisti a ON fp.id_autista = a.id
                WHERE fp.id_passeggero = $1 ORDER BY fp.created_at DESC`, [user.id]);
            avg = await pool.query(
                "SELECT COALESCE(AVG(valutazione),0) AS media, COUNT(*)::int AS totale FROM blablacar.feedback_passeggero WHERE id_passeggero=$1",
                [user.id]);
        }
        r.status = true; r.code = 200; r.message = "Success";
        r.data = {
            media:    parseFloat(avg.rows[0].media).toFixed(1),
            totale:   avg.rows[0].totale,
            feedback: list.rows.map(row => Feedback.fromDatabaseRow(row).toJSON())
        };
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

// ── Elimina feedback (admin) ─────────────────────────────────────────────────
exports.deleteFeedback = async (req, res) => {
    const r     = new ResponseClass();
    const id    = parseInt(req.params.id);
    const tipo  = req.params.tipo;
    const table = tipo === "autista" ? "feedback_autista" : "feedback_passeggero";
    try {
        const result = await pool.query(`DELETE FROM blablacar.${table} WHERE id=$1`, [id]);
        if (result.rowCount === 0) { r.code = 404; r.message = "Feedback non trovato"; }
        else { r.status = true; r.code = 200; r.message = "Feedback eliminato"; }
        res.status(r.code).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};
