const pool          = require("../db");
const ResponseClass = require("../response");

// ── Helper: upsert saldo ──────────────────────────────────────────────────────
async function _upsertWallet(client, userId, ruolo, delta) {
    await client.query(`
        INSERT INTO blablacar.portafoglio (id_utente, ruolo, saldo, updated_at)
        VALUES ($1, $2, $3, NOW())
        ON CONFLICT (id_utente, ruolo)
        DO UPDATE SET saldo = blablacar.portafoglio.saldo + $3, updated_at = NOW()`,
        [userId, ruolo, delta]);
}

// ── Helper: inserisci transazione ─────────────────────────────────────────────
async function _addTransazione(client, userId, ruolo, tipo, importo, descrizione, idViaggio = null) {
    await client.query(
        "INSERT INTO blablacar.transazioni (id_utente, ruolo, tipo, importo, descrizione, id_viaggio) VALUES ($1,$2,$3,$4,$5,$6)",
        [userId, ruolo, tipo, importo, descrizione, idViaggio]);
}

exports._upsertWallet    = _upsertWallet;
exports._addTransazione  = _addTransazione;

// ── GET /portafoglio/me ───────────────────────────────────────────────────────
exports.getMyWallet = async (req, res) => {
    const r    = new ResponseClass();
    const user = req.authData;
    try {
        // Ottieni o crea portafoglio
        const w = await pool.query(
            "SELECT saldo FROM blablacar.portafoglio WHERE id_utente=$1 AND ruolo=$2",
            [user.id, user.role]);
        const saldo = w.rowCount > 0 ? w.rows[0].saldo : 0;

        // Ultime 20 transazioni
        const t = await pool.query(`
            SELECT tr.id, tr.tipo, tr.importo, tr.descrizione, tr.created_at,
                   v.citta_partenza, v.citta_destinazione
            FROM blablacar.transazioni tr
            LEFT JOIN blablacar.viaggi v ON tr.id_viaggio = v.id
            WHERE tr.id_utente=$1 AND tr.ruolo=$2
            ORDER BY tr.created_at DESC LIMIT 20`,
            [user.id, user.role]);

        r.status = true; r.code = 200; r.message = "Success";
        r.data   = { saldo: parseFloat(saldo).toFixed(2), transazioni: t.rows };
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

// ── POST /portafoglio/ricarica ────────────────────────────────────────────────
exports.topUp = async (req, res) => {
    const r       = new ResponseClass();
    const user    = req.authData;
    const importo = parseFloat(req.body.importo);
    if (!importo || importo <= 0 || importo > 10000) {
        r.code = 400; r.message = "Importo non valido (min €0.01, max €10.000)";
        return res.status(400).json(r);
    }
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        await _upsertWallet(client, user.id, user.role, importo);
        await _addTransazione(client, user.id, user.role, "ricarica", importo,
            `Ricarica portafoglio: €${importo.toFixed(2)}`);
        await client.query("COMMIT");
        r.status = true; r.code = 200;
        r.message = `Ricarica di €${importo.toFixed(2)} effettuata con successo`;
        res.status(200).json(r);
    } catch (err) {
        await client.query("ROLLBACK");
        r.message = err.message; res.status(500).json(r);
    } finally { client.release(); }
};

// ── Pagamento passeggero al momento dell'accettazione ────────────────────────
// L'autista NON riceve nulla qui: incassa solo quando il viaggio è completato.
exports.processBookingPayment = async (client, idPasseggero, costo, idViaggio, descrizione) => {
    const importo = parseFloat(costo);
    await _upsertWallet(client, idPasseggero, "Passeggero", -importo);
    await _addTransazione(client, idPasseggero, "Passeggero", "pagamento", importo, descrizione, idViaggio);
    await client.query(
        "UPDATE blablacar.prenotazioni SET pagato=true WHERE id_passeggero=$1 AND id_viaggio=$2",
        [idPasseggero, idViaggio]);
};

// ── Accredito autista al completamento del viaggio ────────────────────────────
exports.processDriverPayout = async (client, idAutista, idPasseggero, costo, idViaggio, descrizione) => {
    const importo = parseFloat(costo);
    await _upsertWallet(client, idAutista, "Autista", importo);
    await _addTransazione(client, idAutista, "Autista", "incasso", importo, descrizione, idViaggio);
    await client.query(
        "UPDATE blablacar.prenotazioni SET incassato=true WHERE id_passeggero=$1 AND id_viaggio=$2",
        [idPasseggero, idViaggio]);
};

// ── Rimborso passeggero (driver non ha ancora incassato) ──────────────────────
exports.processPassengerRefund = async (client, idPasseggero, costo, idViaggio, descrizione) => {
    const importo = parseFloat(costo);
    await _upsertWallet(client, idPasseggero, "Passeggero", importo);
    await _addTransazione(client, idPasseggero, "Passeggero", "rimborso", importo, descrizione, idViaggio);
    await client.query(
        "UPDATE blablacar.prenotazioni SET pagato=false WHERE id_passeggero=$1 AND id_viaggio=$2",
        [idPasseggero, idViaggio]);
};
