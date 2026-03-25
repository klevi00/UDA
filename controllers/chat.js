const pool          = require("../db");
const ResponseClass = require("../response");
const { pushNotification } = require("./notifications");

// ── Helper: verifica che l'utente sia partecipante del viaggio ───────────────
async function _checkPartecipante(pool, idViaggio, userId, userRole) {
    if (userRole === "Autista") {
        const r = await pool.query(
            "SELECT 1 FROM blablacar.viaggi WHERE id=$1 AND id_autista=$2",
            [idViaggio, userId]);
        return r.rowCount > 0;
    }
    if (userRole === "Passeggero") {
        const r = await pool.query(
            "SELECT 1 FROM blablacar.prenotazioni WHERE id_viaggio=$1 AND id_passeggero=$2 AND stato='accettata'",
            [idViaggio, userId]);
        return r.rowCount > 0;
    }
    return userRole === "Admin";
}

// ── GET /chat/:idViaggio ──────────────────────────────────────────────────────
exports.getMessages = async (req, res) => {
    const r         = new ResponseClass();
    const idViaggio = parseInt(req.params.idViaggio);
    const user      = req.authData;
    try {
        const ok = await _checkPartecipante(pool, idViaggio, user.id, user.role);
        if (!ok) {
            r.code = 403;
            r.message = "Non sei un partecipante di questo viaggio";
            return res.status(403).json(r);
        }
        const viaggio = await pool.query(
            "SELECT id, citta_partenza, citta_destinazione, data_ora_partenza, stato_corsa FROM blablacar.viaggi WHERE id=$1",
            [idViaggio]);
        if (viaggio.rowCount === 0) {
            r.code = 404; r.message = "Viaggio non trovato"; return res.status(404).json(r);
        }
        const msgs = await pool.query(
            "SELECT id, id_mittente, ruolo_mittente, nome_mittente, testo, created_at FROM blablacar.messaggi WHERE id_viaggio=$1 ORDER BY created_at ASC",
            [idViaggio]);
        r.status = true; r.code = 200; r.message = "Success";
        r.data = {
            viaggio: viaggio.rows[0],
            messaggi: msgs.rows
        };
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

// ── POST /chat/:idViaggio ─────────────────────────────────────────────────────
exports.sendMessage = async (req, res) => {
    const r         = new ResponseClass();
    const idViaggio = parseInt(req.params.idViaggio);
    const user      = req.authData;
    const { testo } = req.body;
    if (!testo || !testo.trim()) {
        r.code = 400; r.message = "Il messaggio non può essere vuoto";
        return res.status(400).json(r);
    }
    try {
        const ok = await _checkPartecipante(pool, idViaggio, user.id, user.role);
        if (!ok) {
            r.code = 403;
            r.message = "Non sei un partecipante di questo viaggio";
            return res.status(403).json(r);
        }
        const nomeMittente = `${user.nome || ""} ${user.cognome || ""}`.trim() || user.email;
        const result = await pool.query(
            "INSERT INTO blablacar.messaggi (id_viaggio, id_mittente, ruolo_mittente, nome_mittente, testo) VALUES ($1,$2,$3,$4,$5) RETURNING *",
            [idViaggio, user.id, user.role, nomeMittente, testo.trim()]);

        // ── Notifica agli altri partecipanti ──────────────────────────────────
        try {
            const vInfo = await pool.query(
                "SELECT citta_partenza, citta_destinazione, id_autista FROM blablacar.viaggi WHERE id=$1",
                [idViaggio]);
            const v = vInfo.rows[0];
            const rotta = `${v.citta_partenza} → ${v.citta_destinazione}`;
            const notifTitle = `💬 Nuovo messaggio – ${rotta}`;
            const notifBody  = `${nomeMittente}: ${testo.trim().slice(0, 80)}${testo.trim().length > 80 ? "…" : ""}`;

            // Partecipanti = autista + passeggeri accettati, escluso il mittente
            const destinatari = [];
            if (!(user.role === "Autista" && user.id === v.id_autista)) {
                destinatari.push({ id: v.id_autista, role: "Autista" });
            }
            const pass = await pool.query(
                "SELECT id_passeggero FROM blablacar.prenotazioni WHERE id_viaggio=$1 AND stato='accettata'",
                [idViaggio]);
            pass.rows.forEach(p => {
                if (!(user.role === "Passeggero" && user.id === p.id_passeggero)) {
                    destinatari.push({ id: p.id_passeggero, role: "Passeggero" });
                }
            });

            await Promise.all(destinatari.map(d =>
                pushNotification(pool, d.id, d.role, notifTitle, notifBody, `/app/chat/${idViaggio}`)
            ));
        } catch (_) { /* notifiche non bloccanti */ }

        r.status = true; r.code = 201; r.message = "Messaggio inviato";
        r.data = result.rows[0];
        res.status(201).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

// ── GET /chat/miei-viaggi ─────────────────────────────────────────────────────
// Ritorna tutti i viaggi in cui l'utente può chattare
exports.getMieiViaggChat = async (req, res) => {
    const r    = new ResponseClass();
    const user = req.authData;
    try {
        let rows;
        if (user.role === "Autista") {
            const result = await pool.query(`
                SELECT v.id, v.citta_partenza, v.citta_destinazione, v.data_ora_partenza,
                       v.stato_corsa,
                       (SELECT COUNT(*) FROM blablacar.messaggi m WHERE m.id_viaggio = v.id) AS num_messaggi
                FROM blablacar.viaggi v
                WHERE v.id_autista = $1
                ORDER BY v.data_ora_partenza DESC LIMIT 30`, [user.id]);
            rows = result.rows;
        } else {
            const result = await pool.query(`
                SELECT v.id, v.citta_partenza, v.citta_destinazione, v.data_ora_partenza,
                       v.stato_corsa,
                       (SELECT COUNT(*) FROM blablacar.messaggi m WHERE m.id_viaggio = v.id) AS num_messaggi
                FROM blablacar.prenotazioni p
                JOIN blablacar.viaggi v ON p.id_viaggio = v.id
                WHERE p.id_passeggero = $1 AND p.stato = 'accettata'
                ORDER BY v.data_ora_partenza DESC LIMIT 30`, [user.id]);
            rows = result.rows;
        }
        r.status = true; r.code = 200; r.message = "Success"; r.data = rows;
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};
