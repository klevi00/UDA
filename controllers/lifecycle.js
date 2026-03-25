const pool               = require("../db");
const ResponseClass      = require("../response");
const { pushNotification } = require("./notifications");
const wallet             = require("./portafoglio");

const VALID_STATUSES = ["scheduled", "boarding", "started", "completed", "cancelled"];

exports.updateLifecycle = async (req, res) => {
    const r         = new ResponseClass();
    const idViaggio = Number(req.params.idViaggio);
    const { status } = req.body;
    const idAutista = req.authData.id;

    if (!VALID_STATUSES.includes(status)) {
        r.code = 400; r.message = "Stato non valido. Valori: " + VALID_STATUSES.join(", ");
        return res.status(400).json(r);
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const owner = await client.query(
            "SELECT id_autista, citta_partenza, citta_destinazione FROM blablacar.viaggi WHERE id=$1", [idViaggio]);
        if (owner.rowCount === 0)                                           { await client.query("ROLLBACK"); r.code = 404; r.message = "Viaggio non trovato"; return res.status(404).json(r); }
        if (owner.rows[0].id_autista !== idAutista && req.authData.role !== "Admin") { await client.query("ROLLBACK"); r.code = 403; r.message = "Accesso negato"; return res.status(403).json(r); }

        await client.query("UPDATE blablacar.viaggi SET stato_corsa=$1 WHERE id=$2", [status, idViaggio]);

        // Notifica passeggeri accettati quando il viaggio cambia stato
        if (["started", "completed", "cancelled"].includes(status)) {
            const v = owner.rows[0];
            const rotta = `${v.citta_partenza}→${v.citta_destinazione}`;

            const passengers = await client.query(
                `SELECT p.id_passeggero, p.pagato, p.incassato, vi.costo
                 FROM blablacar.prenotazioni p
                 JOIN blablacar.viaggi vi ON vi.id = p.id_viaggio
                 WHERE p.id_viaggio=$1 AND p.stato='accettata'`,
                [idViaggio]);

            if (status === "completed") {
                // Accredita l'autista per ogni passeggero che ha pagato e non è ancora stato incassato
                for (const p of passengers.rows) {
                    if (p.pagato && !p.incassato) {
                        await wallet.processDriverPayout(
                            client, v.id_autista, p.id_passeggero, p.costo, idViaggio,
                            `Incasso viaggio completato ${rotta}`);
                    }
                }
                // Notifica autista del guadagno totale
                const totale = passengers.rows
                    .filter(p => p.pagato && !p.incassato)
                    .reduce((s, p) => s + parseFloat(p.costo), 0);
                if (totale > 0) {
                    await pushNotification(client, v.id_autista, "Autista",
                        "💰 Guadagno accreditato!",
                        `Viaggio ${rotta} completato. €${totale.toFixed(2)} accreditati sul tuo portafoglio.`,
                        "/app/wallet");
                }
            }

            if (status === "cancelled") {
                // Rimborsa ogni passeggero che aveva già pagato
                for (const p of passengers.rows) {
                    if (p.pagato) {
                        await wallet.processPassengerRefund(
                            client, p.id_passeggero, p.costo, idViaggio,
                            `Rimborso viaggio cancellato ${rotta}`);
                        await pushNotification(client, p.id_passeggero, "Passeggero",
                            "↩️ Rimborso effettuato",
                            `Il viaggio ${rotta} è stato cancellato. €${Number(p.costo).toFixed(2)} rimborsati.`,
                            "/app/wallet");
                    }
                }
            }

            const msgs = {
                started:   { title: "Viaggio iniziato!", body: `Il viaggio ${rotta} è partito.`, link: "/app/bookings" },
                completed: { title: "Viaggio completato", body: `Il viaggio ${rotta} è terminato. Puoi ora lasciare un feedback!`, link: "/app/feedback" },
                cancelled: { title: "Viaggio cancellato", body: `Il viaggio ${rotta} è stato cancellato.`, link: "/app/bookings" }
            };
            for (const p of passengers.rows) {
                await pushNotification(client, p.id_passeggero, "Passeggero", msgs[status].title, msgs[status].body, msgs[status].link);
            }
        }

        await client.query("COMMIT");
        r.status = true; r.code = 200; r.message = "Stato aggiornato"; r.data = { idViaggio, status };
        res.status(200).json(r);
    } catch (err) {
        await client.query("ROLLBACK");
        r.message = err.message; res.status(500).json(r);
    } finally { client.release(); }
};

exports.joinWaitlist = async (req, res) => {
    const r           = new ResponseClass();
    const idViaggio   = Number(req.params.idViaggio);
    const idPasseggero = req.authData.id;
    try {
        // Verifica che il viaggio esista
        const v = await pool.query("SELECT pieno, citta_partenza, citta_destinazione FROM blablacar.viaggi WHERE id=$1 AND data_ora_partenza > NOW()", [idViaggio]);
        if (v.rowCount === 0) { r.code = 404; r.message = "Viaggio non trovato o già passato"; return res.status(404).json(r); }
        // Se il viaggio non è pieno, suggerisci prenotazione diretta
        if (!v.rows[0].pieno) { r.code = 400; r.message = "Il viaggio ha ancora posti: effettua una prenotazione normale"; return res.status(400).json(r); }
        // Già prenotato?
        const dup = await pool.query("SELECT 1 FROM blablacar.prenotazioni WHERE id_viaggio=$1 AND id_passeggero=$2", [idViaggio, idPasseggero]);
        if (dup.rowCount > 0) { r.code = 409; r.message = "Hai già una prenotazione per questo viaggio"; return res.status(409).json(r); }

        await pool.query(
            "INSERT INTO blablacar.waitlist (id_viaggio,id_passeggero,created_at) VALUES ($1,$2,NOW()) ON CONFLICT DO NOTHING",
            [idViaggio, idPasseggero]);
        r.status = true; r.code = 201; r.message = "Aggiunto alla lista d'attesa";
        res.status(201).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.getWaitlistStatus = async (req, res) => {
    const r           = new ResponseClass();
    const idViaggio   = Number(req.params.idViaggio);
    const idPasseggero = req.authData.id;
    try {
        const result = await pool.query(
            "SELECT created_at FROM blablacar.waitlist WHERE id_viaggio=$1 AND id_passeggero=$2",
            [idViaggio, idPasseggero]);
        r.status = true; r.code = 200; r.message = "Success";
        r.data = { onWaitlist: result.rowCount > 0, since: result.rows[0]?.created_at || null };
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};
