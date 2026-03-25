const pool          = require("../db");
const ResponseClass = require("../response");

// Helper interno: crea una notifica usando un client o pool
async function pushNotification(db, userId, role, title, body, link = null) {
    await db.query(
        "INSERT INTO blablacar.notifications (user_id, role, title, body, link) VALUES ($1,$2,$3,$4,$5)",
        [userId, role, title, body, link]
    );
}
exports.pushNotification = pushNotification;

exports.listMine = async (req, res) => {
    const r = new ResponseClass();
    try {
        const result = await pool.query(
            `SELECT id, user_id AS "userId", role, title, body, read, link, created_at AS "createdAt"
             FROM blablacar.notifications
             WHERE user_id = $1 AND role = $2
             ORDER BY created_at DESC LIMIT 60`,
            [req.authData.id, req.authData.role]);
        r.status = true; r.code = 200; r.message = "Success"; r.data = result.rows;
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.create = async (req, res) => {
    const r = new ResponseClass();
    const { userId, role, title, body } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO blablacar.notifications (user_id, role, title, body)
             VALUES ($1,$2,$3,$4) RETURNING id, user_id AS "userId", role, title, body, read, created_at AS "createdAt"`,
            [Number(userId), role, title, body]);
        r.status = true; r.code = 201; r.message = "Notifica creata"; r.data = result.rows[0];
        res.status(201).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.markRead = async (req, res) => {
    const r = new ResponseClass();
    try {
        const result = await pool.query(
            "UPDATE blablacar.notifications SET read=true WHERE id=$1 AND user_id=$2 AND role=$3 RETURNING id,read",
            [Number(req.params.id), req.authData.id, req.authData.role]);
        if (result.rowCount === 0) { r.code = 404; r.message = "Notifica non trovata"; return res.status(404).json(r); }
        r.status = true; r.code = 200; r.message = "Letta"; r.data = result.rows[0];
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};

exports.markAllRead = async (req, res) => {
    const r = new ResponseClass();
    try {
        await pool.query("UPDATE blablacar.notifications SET read=true WHERE user_id=$1 AND role=$2",
            [req.authData.id, req.authData.role]);
        r.status = true; r.code = 200; r.message = "Tutte lette";
        res.status(200).json(r);
    } catch (err) { r.message = err.message; res.status(500).json(r); }
};
