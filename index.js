require('dotenv').config({ path: "./db.env" });

const express    = require("express");
const cors       = require("cors");
const path       = require("path");
const helmet     = require("helmet");
const rateLimit  = require("express-rate-limit");

const app = express();

if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET mancante in db.env");
}

// ── Middleware globali ──────────────────────────────────────────────────────
app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 500, standardHeaders: true, legacyHeaders: false }));

// Serve foto profilo autisti
app.use("/uploads", (_req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
}, express.static(path.join(__dirname, "uploads")));

// ── Routes ──────────────────────────────────────────────────────────────────
app.use("/login",          require("./routes/login"));
app.use("/autisti",        require("./routes/autisti"));
app.use("/passeggeri",     require("./routes/passeggeri"));
app.use("/viaggi",         require("./routes/viaggi"));
app.use("/prenotazioni",   require("./routes/prenotazioni"));
app.use("/feedback",       require("./routes/feedback"));
app.use("/lifecycle",      require("./routes/lifecycle"));
app.use("/notifications",  require("./routes/notifications"));
app.use("/analytics",      require("./routes/analytics"));
app.use("/chat",           require("./routes/chat"));
app.use("/portafoglio",    require("./routes/portafoglio"));

app.get("/", (_req, res) => res.json({ status: true, message: "BlaBlaCar Urban – API attive" }));

// ── Error handler ────────────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ status: false, code: 500, message: err.message || "Errore interno" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server avviato su porta ${PORT}`));

module.exports = app;
