const pool          = require("../db");
const ResponseClass = require("../response");
const PDFDocument   = require("pdfkit");

exports.getOverview = async (req, res) => {
    const r = new ResponseClass();
    try {
        const [autisti, passeggeri, viaggi, prenotazioni, feedbackA, feedbackP, waitlist, completati] = await Promise.all([
            pool.query("SELECT COUNT(*)::int AS c FROM blablacar.autisti"),
            pool.query("SELECT COUNT(*)::int AS c FROM blablacar.passeggeri"),
            pool.query("SELECT COUNT(*)::int AS c FROM blablacar.viaggi"),
            pool.query("SELECT COUNT(*)::int AS c FROM blablacar.prenotazioni"),
            pool.query("SELECT COUNT(*)::int AS c FROM blablacar.feedback_autista"),
            pool.query("SELECT COUNT(*)::int AS c FROM blablacar.feedback_passeggero"),
            pool.query("SELECT COUNT(*)::int AS c FROM blablacar.waitlist"),
            pool.query("SELECT COUNT(*)::int AS c FROM blablacar.viaggi WHERE stato_corsa='completed'")
        ]);
        r.status = true; r.code = 200; r.message = "Success";
        r.data = {
            users:            { autisti: autisti.rows[0].c, passeggeri: passeggeri.rows[0].c },
            viaggi:           viaggi.rows[0].c,
            viaggiCompletati: completati.rows[0].c,
            prenotazioni:     prenotazioni.rows[0].c,
            feedback:         feedbackA.rows[0].c + feedbackP.rows[0].c,
            waitlist:         waitlist.rows[0].c
        };
        res.status(200).json(r);
    } catch (err) { r.code = 500; r.message = err.message; res.status(500).json(r); }
};

exports.getMyStats = async (req, res) => {
    const r    = new ResponseClass();
    const user = req.authData;
    try {
        let viaggiPerMese, totaleSoldi, citta, avgRating, totalViaggi;

        if (user.role === "Passeggero") {
            // Viaggi per mese (ultimi 8 mesi)
            const vpm = await pool.query(`
                SELECT TO_CHAR(DATE_TRUNC('month', v.data_ora_partenza), 'Mon YY') AS mese,
                       DATE_TRUNC('month', v.data_ora_partenza) AS mese_ord,
                       COUNT(*)::int AS viaggi,
                       COALESCE(SUM(v.costo), 0)::float AS spesa
                FROM blablacar.prenotazioni p
                JOIN blablacar.viaggi v ON p.id_viaggio = v.id
                WHERE p.id_passeggero = $1 AND p.stato = 'accettata'
                  AND v.data_ora_partenza >= NOW() - INTERVAL '8 months'
                GROUP BY DATE_TRUNC('month', v.data_ora_partenza)
                ORDER BY mese_ord`, [user.id]);

            // Totale spesa
            const ts = await pool.query(`
                SELECT COALESCE(SUM(v.costo), 0)::float AS totale, COUNT(*)::int AS totale_viaggi
                FROM blablacar.prenotazioni p
                JOIN blablacar.viaggi v ON p.id_viaggio = v.id
                WHERE p.id_passeggero = $1 AND p.stato = 'accettata'`, [user.id]);

            // Città visitate (top 10)
            const cv = await pool.query(`
                SELECT citta, SUM(volte)::int AS volte FROM (
                    SELECT INITCAP(LOWER(v.citta_partenza)) AS citta, COUNT(*)::int AS volte
                    FROM blablacar.prenotazioni p
                    JOIN blablacar.viaggi v ON p.id_viaggio = v.id
                    WHERE p.id_passeggero = $1 AND p.stato = 'accettata'
                    GROUP BY LOWER(v.citta_partenza)
                    UNION ALL
                    SELECT INITCAP(LOWER(v.citta_destinazione)) AS citta, COUNT(*)::int AS volte
                    FROM blablacar.prenotazioni p
                    JOIN blablacar.viaggi v ON p.id_viaggio = v.id
                    WHERE p.id_passeggero = $1 AND p.stato = 'accettata'
                    GROUP BY LOWER(v.citta_destinazione)
                ) sub
                GROUP BY citta
                ORDER BY volte DESC LIMIT 10`, [user.id]);

            // Rating medio ricevuto
            const ar = await pool.query(
                "SELECT COALESCE(AVG(valutazione),0)::float AS media FROM blablacar.feedback_passeggero WHERE id_passeggero=$1",
                [user.id]);

            viaggiPerMese = vpm.rows.map(r => ({ mese: r.mese, viaggi: r.viaggi, soldi: parseFloat(r.spesa).toFixed(2) }));
            totaleSoldi   = parseFloat(ts.rows[0].totale).toFixed(2);
            totalViaggi   = ts.rows[0].totale_viaggi;
            citta         = cv.rows;
            avgRating     = parseFloat(ar.rows[0].media).toFixed(1);

        } else { // Autista
            const vpm = await pool.query(`
                SELECT TO_CHAR(DATE_TRUNC('month', data_ora_partenza), 'Mon YY') AS mese,
                       DATE_TRUNC('month', data_ora_partenza) AS mese_ord,
                       COUNT(*)::int AS viaggi,
                       COALESCE(SUM(costo), 0)::float AS guadagno
                FROM blablacar.viaggi
                WHERE id_autista = $1
                  AND data_ora_partenza >= NOW() - INTERVAL '8 months'
                GROUP BY DATE_TRUNC('month', data_ora_partenza)
                ORDER BY mese_ord`, [user.id]);

            const ts = await pool.query(`
                SELECT COALESCE(SUM(costo), 0)::float AS totale, COUNT(*)::int AS totale_viaggi
                FROM blablacar.viaggi WHERE id_autista = $1`, [user.id]);

            const cv = await pool.query(`
                SELECT citta, SUM(volte)::int AS volte FROM (
                    SELECT INITCAP(LOWER(citta_partenza)) AS citta, COUNT(*)::int AS volte
                    FROM blablacar.viaggi WHERE id_autista = $1
                    GROUP BY LOWER(citta_partenza)
                    UNION ALL
                    SELECT INITCAP(LOWER(citta_destinazione)) AS citta, COUNT(*)::int AS volte
                    FROM blablacar.viaggi WHERE id_autista = $1
                    GROUP BY LOWER(citta_destinazione)
                ) sub
                GROUP BY citta
                ORDER BY volte DESC LIMIT 10`, [user.id]);

            const ar = await pool.query(
                "SELECT COALESCE(AVG(valutazione),0)::float AS media FROM blablacar.feedback_autista WHERE id_autista=$1",
                [user.id]);

            viaggiPerMese = vpm.rows.map(r => ({ mese: r.mese, viaggi: r.viaggi, soldi: parseFloat(r.guadagno).toFixed(2) }));
            totaleSoldi   = parseFloat(ts.rows[0].totale).toFixed(2);
            totalViaggi   = ts.rows[0].totale_viaggi;
            citta         = cv.rows;
            avgRating     = parseFloat(ar.rows[0].media).toFixed(1);
        }

        r.status = true; r.code = 200; r.message = "Success";
        r.data = { viaggiPerMese, totaleSoldi, totalViaggi, citta, avgRating };
        res.status(200).json(r);
    } catch (err) { r.code = 500; r.message = err.message; res.status(500).json(r); }
};

// ── GET /analytics/storia-pdf ────────────────────────────────────────────────
exports.getStoricoPDF = async (req, res) => {
    const user = req.authData;
    try {
        let viaggi = [];
        let nomeUtente = `${user.nome || ""} ${user.cognome || ""}`.trim();
        let totaleSoldi = 0;
        let tipoSoldi   = "Spesa";

        if (user.role === "Passeggero") {
            const result = await pool.query(`
                SELECT v.citta_partenza, v.citta_destinazione, v.data_ora_partenza,
                       v.costo, v.tempo, p.stato, p.data_ora_prenotazione,
                       a.nome AS autista_nome, a.cognome AS autista_cognome
                FROM blablacar.prenotazioni p
                JOIN blablacar.viaggi v  ON p.id_viaggio  = v.id
                JOIN blablacar.autisti a ON v.id_autista  = a.id
                WHERE p.id_passeggero = $1
                ORDER BY v.data_ora_partenza DESC`, [user.id]);
            viaggi = result.rows;
            totaleSoldi = viaggi.filter(v => v.stato === "accettata")
                               .reduce((s, v) => s + Number(v.costo), 0);
            tipoSoldi = "Spesa totale";
        } else if (user.role === "Autista") {
            const result = await pool.query(`
                SELECT v.citta_partenza, v.citta_destinazione, v.data_ora_partenza,
                       v.costo, v.tempo, v.stato_corsa,
                       COUNT(p.id_passeggero)::int AS n_passeggeri
                FROM blablacar.viaggi v
                LEFT JOIN blablacar.prenotazioni p ON p.id_viaggio = v.id AND p.stato='accettata'
                WHERE v.id_autista = $1
                GROUP BY v.id
                ORDER BY v.data_ora_partenza DESC`, [user.id]);
            viaggi = result.rows;
            totaleSoldi = viaggi.reduce((s, v) => s + Number(v.costo) * (v.n_passeggeri || 0), 0);
            tipoSoldi = "Guadagno totale";
        }

        // ── Genera PDF ───────────────────────────────────────────────────────
        const doc = new PDFDocument({ margin: 50, size: "A4" });

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="storico_viaggi_${user.id}.pdf"`);
        doc.pipe(res);

        // Intestazione
        doc.fontSize(22).fillColor("#6B46FF").text("BlaBlaCar Urban", { align: "center" });
        doc.fontSize(13).fillColor("#444").text("Storico Viaggi Personale", { align: "center" });
        doc.moveDown(0.5);
        doc.fontSize(11).fillColor("#666").text(`Utente: ${nomeUtente} (${user.role})`, { align: "center" });
        doc.text(`Email: ${user.email}`, { align: "center" });
        doc.text(`Generato il: ${new Date().toLocaleDateString("it-IT")}`, { align: "center" });
        doc.moveDown();

        // Linea separatrice
        doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor("#E0E0E0").stroke();
        doc.moveDown(0.5);

        // Riepilogo
        doc.fontSize(13).fillColor("#1A2035").text("Riepilogo");
        doc.moveDown(0.3);
        doc.fontSize(11).fillColor("#444");
        doc.text(`Totale viaggi: ${viaggi.length}`);
        doc.text(`${tipoSoldi}: €${totaleSoldi.toFixed(2)}`);
        doc.moveDown();

        // Tabella viaggi
        doc.fontSize(13).fillColor("#1A2035").text("Dettaglio Viaggi");
        doc.moveDown(0.3);

        // Header tabella
        const COL = { rotta: 50, data: 230, costo: 340, extra: 410, stato: 470 };
        doc.fontSize(9).fillColor("#6B46FF");
        doc.text("PARTENZA -> ARRIVO", COL.rotta, doc.y, { width: 175, continued: false });
        const hY = doc.y - doc.currentLineHeight();
        doc.text("DATA",        COL.data,  hY, { width: 100 });
        doc.text("COSTO",       COL.costo, hY, { width: 65 });
        doc.text("MIN",         COL.extra, hY, { width: 55 });
        doc.text("STATO",       COL.stato, hY, { width: 75 });
        doc.moveDown(0.3);
        doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor("#E0E0E0").stroke();
        doc.moveDown(0.2);

        function ucFirst(str) {
            if (!str) return str;
            return str[0].toUpperCase() + str.slice(1);
        }

        // Righe
        viaggi.forEach((v, i) => {
            if (doc.y > 720) { doc.addPage(); }
            const rotta  = `${ucFirst(v.citta_partenza)} -> ${ucFirst(v.citta_destinazione)}`;
            const data   = new Date(v.data_ora_partenza).toLocaleDateString("it-IT");
            const costo  = `€${Number(v.costo).toFixed(2)}`;
            const min    = `${v.tempo} min`;
            const stato  = v.stato || v.stato_corsa || "";

            const rowY = doc.y;
            doc.fontSize(9).fillColor(i % 2 === 0 ? "#1A2035" : "#444");
            doc.text(rotta, COL.rotta, rowY, { width: 175 });
            doc.text(data,  COL.data,  rowY, { width: 100 });
            doc.text(costo, COL.costo, rowY, { width: 65 });
            doc.text(min,   COL.extra, rowY, { width: 55 });
            doc.text(stato, COL.stato, rowY, { width: 75 });
            doc.moveDown(0.1);
        });

        if (viaggi.length === 0) {
            doc.fontSize(11).fillColor("#999").text("Nessun viaggio trovato.", { align: "center" });
        }

        // Footer
        doc.moveDown(2);
        doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor("#E0E0E0").stroke();
        doc.moveDown(0.3);
        doc.fontSize(9).fillColor("#999").text("BlaBlaCar Urban – Documento generato automaticamente", { align: "center" });

        doc.end();
    } catch (err) {
        if (!res.headersSent) {
            res.status(500).json({ status: false, message: err.message });
        }
    }
};
