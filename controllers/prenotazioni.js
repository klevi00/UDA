const pool               = require("../db");
const ResponseClass      = require("../response");
const Prenotazione       = require("../models/prenotazione");
const { pushNotification } = require("./notifications");
const wallet             = require("./portafoglio");

// ── Crea prenotazione ────────────────────────────────────────────────────────
exports.createPrenotazione = async (req, res) => {
    const r            = new ResponseClass();
    const idPasseggero = req.authData.id;
    const { id_viaggio } = req.body;
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const viaggioRes = await client.query(`
            SELECT v.*, a.accettazione_automatica, a.nome AS autista_nome, a.cognome AS autista_cognome
            FROM blablacar.viaggi v
            JOIN blablacar.autisti a ON v.id_autista = a.id
            WHERE v.id=$1 AND v.pieno=false AND v.data_ora_partenza > NOW()
              AND v.stato_corsa IN ('scheduled','boarding')`, [id_viaggio]);

        if (viaggioRes.rowCount === 0) {
            await client.query("ROLLBACK");
            r.code = 400; r.message = "Viaggio non disponibile o già al completo";
            return res.status(400).json(r);
        }
        const v = viaggioRes.rows[0];

        const dup = await client.query(
            "SELECT 1 FROM blablacar.prenotazioni WHERE id_passeggero=$1 AND id_viaggio=$2",
            [idPasseggero, id_viaggio]);
        if (dup.rowCount > 0) {
            await client.query("ROLLBACK");
            r.code = 409; r.message = "Hai già una prenotazione per questo viaggio";
            return res.status(409).json(r);
        }
        const onWaitlist = await client.query(
            "SELECT 1 FROM blablacar.waitlist WHERE id_viaggio=$1 AND id_passeggero=$2",
            [id_viaggio, idPasseggero]);
        if (onWaitlist.rowCount > 0) {
            await client.query("ROLLBACK");
            r.code = 409; r.message = "Sei già in lista d'attesa per questo viaggio";
            return res.status(409).json(r);
        }

        // Verifica saldo sufficiente
        const walletRes = await client.query(
            "SELECT saldo FROM blablacar.portafoglio WHERE id_utente=$1 AND ruolo='Passeggero'",
            [idPasseggero]);
        const saldo = walletRes.rowCount > 0 ? parseFloat(walletRes.rows[0].saldo) : 0;
        if (saldo < parseFloat(v.costo)) {
            await client.query("ROLLBACK");
            r.code = 402;
            r.message = `Saldo insufficiente. Hai €${saldo.toFixed(2)}, serve €${Number(v.costo).toFixed(2)}.`;
            return res.status(402).json(r);
        }

        const pass = await client.query("SELECT nome,cognome FROM blablacar.passeggeri WHERE id=$1", [idPasseggero]);
        const pNome = pass.rows[0] ? `${pass.rows[0].nome} ${pass.rows[0].cognome}` : "Un passeggero";
        const rotta = `${v.citta_partenza}→${v.citta_destinazione}`;

        if (v.accettazione_automatica) {
            await client.query(
                "INSERT INTO blablacar.prenotazioni (id_passeggero,id_viaggio,data_ora_prenotazione,stato,pagato) VALUES ($1,$2,NOW(),'accettata',false)",
                [idPasseggero, id_viaggio]);
            await wallet.processBookingPayment(
                client, idPasseggero, v.costo, id_viaggio,
                `Pagamento viaggio ${rotta}`);
            const count = await client.query(
                "SELECT COUNT(*)::int AS tot FROM blablacar.prenotazioni WHERE id_viaggio=$1 AND stato='accettata'",
                [id_viaggio]);
            if (count.rows[0].tot >= v.max_passeggeri)
                await client.query("UPDATE blablacar.viaggi SET pieno=true WHERE id=$1", [id_viaggio]);
            await pushNotification(client, idPasseggero, "Passeggero",
                "✅ Prenotazione accettata automaticamente!",
                `La tua prenotazione per ${rotta} è stata accettata. €${Number(v.costo).toFixed(2)} addebitati.`,
                "/app/bookings");
            await pushNotification(client, v.id_autista, "Autista",
                "💰 Nuova prenotazione automatica",
                `${pNome} ha prenotato ${rotta}. €${Number(v.costo).toFixed(2)} accreditati.`,
                "/app/my-trips");
            await client.query("COMMIT");
            r.status = true; r.code = 201;
            r.message = "Prenotazione accettata automaticamente! Pagamento effettuato.";
        } else {
            await client.query(
                "INSERT INTO blablacar.prenotazioni (id_passeggero,id_viaggio,data_ora_prenotazione,stato) VALUES ($1,$2,NOW(),'inElaborazione')",
                [idPasseggero, id_viaggio]);
            await pushNotification(client, v.id_autista, "Autista",
                "🔔 Nuova richiesta di prenotazione",
                `${pNome} ha richiesto di partecipare al viaggio ${rotta}.`,
                "/app/my-trips");
            await client.query("COMMIT");
            r.status = true; r.code = 201; r.message = "Prenotazione inviata, in attesa di conferma";
        }
        res.status(201).json(r);
    } catch (err) {
        await client.query("ROLLBACK");
        r.message = err.message; res.status(500).json(r);
    } finally { client.release(); }
};

// ── Le mie prenotazioni (passeggero) ────────────────────────────────────────
exports.getMyPrenotazioni = async (req, res) => {
    const r            = new ResponseClass();
    const idPasseggero = req.authData.id;
    try {
        const result = await pool.query(`
            SELECT p.*, v.citta_partenza, v.citta_destinazione, v.data_ora_partenza,
                   v.costo, v.tempo, v.stato_corsa, v.id_autista,
                   a.nome AS autista_nome, a.cognome AS autista_cognome
            FROM blablacar.prenotazioni p
            JOIN blablacar.viaggi v  ON p.id_viaggio  = v.id
            JOIN blablacar.autisti a ON v.id_autista  = a.id
            WHERE p.id_passeggero = $1
            ORDER BY p.data_ora_prenotazione DESC`, [idPasseggero]);
        r.status = true; r.code = 200; r.message = `Trovate ${result.rowCount} prenotazioni`;
        r.data = result.rows.map(row => Prenotazione.fromDatabaseRow(row).toJSON());
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

// ── Prenotazioni di un viaggio (autista) ────────────────────────────────────
exports.getPrenotazioniViaggio = async (req, res) => {
    const r         = new ResponseClass();
    const idAutista = req.authData.id;
    const idViaggio = parseInt(req.params.idViaggio);
    try {
        const check = await pool.query("SELECT id_autista FROM blablacar.viaggi WHERE id=$1", [idViaggio]);
        if (check.rowCount === 0)                   { r.code = 404; r.message = "Viaggio non trovato"; return res.status(404).json(r); }
        if (check.rows[0].id_autista !== idAutista) { r.code = 403; r.message = "Accesso negato";      return res.status(403).json(r); }
        const result = await pool.query(`
            SELECT p.*, pas.nome, pas.cognome, pas.numero_telefono, pas.email
            FROM blablacar.prenotazioni p
            JOIN blablacar.passeggeri pas ON p.id_passeggero = pas.id
            WHERE p.id_viaggio = $1
            ORDER BY p.data_ora_prenotazione ASC`, [idViaggio]);
        r.status = true; r.code = 200; r.message = `Trovate ${result.rowCount} prenotazioni`;
        r.data = result.rows.map(row => Prenotazione.fromDatabaseRow(row).toJSON());
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

// ── Accetta / Rifiuta (autista) ─────────────────────────────────────────────
exports.updateStatoPrenotazione = async (req, res) => {
    const r         = new ResponseClass();
    const idAutista = req.authData.id;
    const { idViaggio, idPasseggero } = req.params;
    const { stato } = req.body;
    if (!["accettata", "rifiutata"].includes(stato)) {
        r.code = 400; r.message = 'Stato non valido. Usa "accettata" o "rifiutata"';
        return res.status(400).json(r);
    }
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const check = await client.query(
            "SELECT id_autista, max_passeggeri, costo, citta_partenza, citta_destinazione FROM blablacar.viaggi WHERE id=$1",
            [idViaggio]);
        if (check.rowCount === 0)                   { await client.query("ROLLBACK"); r.code = 404; r.message = "Viaggio non trovato"; return res.status(404).json(r); }
        if (check.rows[0].id_autista !== idAutista) { await client.query("ROLLBACK"); r.code = 403; r.message = "Accesso negato";      return res.status(403).json(r); }
        const v = check.rows[0];
        const rotta = `${v.citta_partenza}→${v.citta_destinazione}`;

        const upd = await client.query(
            "UPDATE blablacar.prenotazioni SET stato=$1 WHERE id_passeggero=$2 AND id_viaggio=$3 RETURNING stato",
            [stato, idPasseggero, idViaggio]);
        if (upd.rowCount === 0) {
            await client.query("ROLLBACK"); r.code = 404; r.message = "Prenotazione non trovata";
            return res.status(404).json(r);
        }

        if (stato === "accettata") {
            await wallet.processBookingPayment(
                client, Number(idPasseggero), v.costo, Number(idViaggio),
                `Pagamento viaggio ${rotta}`);
            const count = await client.query(
                "SELECT COUNT(*)::int AS tot FROM blablacar.prenotazioni WHERE id_viaggio=$1 AND stato='accettata'",
                [idViaggio]);
            if (count.rows[0].tot >= v.max_passeggeri)
                await client.query("UPDATE blablacar.viaggi SET pieno=true WHERE id=$1", [idViaggio]);
            await pushNotification(client, Number(idPasseggero), "Passeggero",
                "✅ Prenotazione accettata!",
                `La tua prenotazione per ${rotta} è stata accettata. €${Number(v.costo).toFixed(2)} addebitati.`,
                "/app/bookings");
        } else {
            await client.query("UPDATE blablacar.viaggi SET pieno=false WHERE id=$1", [idViaggio]);
            await pushNotification(client, Number(idPasseggero), "Passeggero",
                "❌ Prenotazione rifiutata",
                `La tua prenotazione per ${rotta} non è stata accettata.`,
                "/app/bookings");
            await _promoteWaitlist(client, Number(idViaggio), v);
        }

        await client.query("COMMIT");
        r.status = true; r.code = 200; r.message = `Prenotazione ${stato}`;
        res.status(200).json(r);
    } catch (err) {
        await client.query("ROLLBACK");
        r.message = err.message; res.status(500).json(r);
    } finally { client.release(); }
};

// ── Cancella prenotazione (passeggero) ──────────────────────────────────────
exports.deletePrenotazione = async (req, res) => {
    const r            = new ResponseClass();
    const idPasseggero = req.authData.id;
    const { idViaggio } = req.params;
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const pren = await client.query(`
            SELECT p.stato, p.pagato, v.costo, v.id_autista, v.citta_partenza, v.citta_destinazione
            FROM blablacar.prenotazioni p
            JOIN blablacar.viaggi v ON p.id_viaggio = v.id
            WHERE p.id_passeggero=$1 AND p.id_viaggio=$2`,
            [idPasseggero, idViaggio]);

        if (pren.rowCount === 0) {
            await client.query("ROLLBACK");
            r.code = 404; r.message = "Prenotazione non trovata"; return res.status(404).json(r);
        }

        const { stato, pagato, costo, citta_partenza, citta_destinazione } = pren.rows[0];
        const rotta = `${citta_partenza}→${citta_destinazione}`;

        if (stato === "accettata" && pagato) {
            await wallet.processPassengerRefund(
                client, idPasseggero, costo, Number(idViaggio),
                `Rimborso cancellazione viaggio ${rotta}`);
            await client.query(
                "DELETE FROM blablacar.prenotazioni WHERE id_passeggero=$1 AND id_viaggio=$2",
                [idPasseggero, idViaggio]);
            await client.query("UPDATE blablacar.viaggi SET pieno=false WHERE id=$1", [idViaggio]);
            await _promoteWaitlist(client, Number(idViaggio), { citta_partenza, citta_destinazione });
            r.message = `Prenotazione cancellata. Rimborso di €${Number(costo).toFixed(2)} effettuato.`;
        } else if (stato === "inElaborazione") {
            await client.query(
                "DELETE FROM blablacar.prenotazioni WHERE id_passeggero=$1 AND id_viaggio=$2",
                [idPasseggero, idViaggio]);
            r.message = "Prenotazione cancellata.";
        } else {
            await client.query("ROLLBACK");
            r.code = 400; r.message = "Impossibile cancellare questa prenotazione";
            return res.status(400).json(r);
        }

        await client.query("COMMIT");
        r.status = true; r.code = 200;
        res.status(200).json(r);
    } catch (err) {
        await client.query("ROLLBACK");
        r.message = err.message; res.status(500).json(r);
    } finally { client.release(); }
};

// ── Helper: promuovi primo in waitlist ──────────────────────────────────────
async function _promoteWaitlist(client, idViaggio, viaInfo) {
    const wl = await client.query(
        "SELECT id_passeggero FROM blablacar.waitlist WHERE id_viaggio=$1 ORDER BY created_at ASC LIMIT 1",
        [idViaggio]);
    if (wl.rowCount === 0) return;
    const nextPasseggero = wl.rows[0].id_passeggero;
    await client.query(
        "INSERT INTO blablacar.prenotazioni (id_passeggero,id_viaggio,data_ora_prenotazione,stato) VALUES ($1,$2,NOW(),'inElaborazione') ON CONFLICT DO NOTHING",
        [nextPasseggero, idViaggio]);
    await client.query("DELETE FROM blablacar.waitlist WHERE id_viaggio=$1 AND id_passeggero=$2", [idViaggio, nextPasseggero]);
    await pushNotification(client, nextPasseggero, "Passeggero",
        "🔔 Posto disponibile!",
        `Si è liberato un posto nel viaggio ${viaInfo.citta_partenza}→${viaInfo.citta_destinazione}! La tua richiesta è ora in attesa di conferma.`,
        "/app/bookings");
}
