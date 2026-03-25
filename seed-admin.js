require("dotenv").config({ path: "./db.env" });
const pool   = require("./db");
const bcrypt = require("bcryptjs");

async function main() {
  const nome     = "Matteo";
  const cognome  = "Sangaletti";
  const email    = "sanga@gmail.com";
  const password = "123456";           // <-- cambia qui

  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO blablacar.admins (nome, cognome, email, password)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET password = $4`,
    [nome, cognome, email, hash]
  );
  console.log(`Admin creato: ${email} / ${password}`);
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
