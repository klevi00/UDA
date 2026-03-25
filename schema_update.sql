-- ═══════════════════════════════════════════════════════════════════
-- BlaBlaCar Urban – Aggiornamento schema (nuove funzionalità)
-- Eseguire con: psql -U postgres -d blablacar -f schema_update.sql
-- ═══════════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────────────────────────
-- 1. Accettazione automatica prenotazioni (per autisti)
-- ─────────────────────────────────────────────────────────────────
ALTER TABLE blablacar.autisti
    ADD COLUMN IF NOT EXISTS accettazione_automatica BOOLEAN NOT NULL DEFAULT FALSE;

-- ─────────────────────────────────────────────────────────────────
-- 2. Chat per viaggio
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS blablacar.messaggi (
    id              SERIAL PRIMARY KEY,
    id_viaggio      INT          NOT NULL REFERENCES blablacar.viaggi(id) ON DELETE CASCADE,
    id_mittente     INT          NOT NULL,
    ruolo_mittente  VARCHAR(20)  NOT NULL CHECK (ruolo_mittente IN ('Autista','Passeggero')),
    nome_mittente   VARCHAR(50)  NOT NULL,
    testo           TEXT         NOT NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messaggi_viaggio
    ON blablacar.messaggi (id_viaggio, created_at);

-- ─────────────────────────────────────────────────────────────────
-- 3. Portafoglio virtuale
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS blablacar.portafoglio (
    id_utente   INT          NOT NULL,
    ruolo       VARCHAR(20)  NOT NULL,
    saldo       FLOAT        NOT NULL DEFAULT 0,
    updated_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id_utente, ruolo)
);

-- ─────────────────────────────────────────────────────────────────
-- 4. Storico transazioni
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS blablacar.transazioni (
    id          SERIAL PRIMARY KEY,
    id_utente   INT          NOT NULL,
    ruolo       VARCHAR(20)  NOT NULL,
    tipo        VARCHAR(30)  NOT NULL  -- 'ricarica', 'pagamento', 'rimborso', 'incasso'
                    CHECK (tipo IN ('ricarica', 'pagamento', 'rimborso', 'incasso')),
    importo     FLOAT        NOT NULL,
    descrizione TEXT,
    id_viaggio  INT REFERENCES blablacar.viaggi(id) ON DELETE SET NULL,
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transazioni_user
    ON blablacar.transazioni (id_utente, ruolo, created_at DESC);

-- ─────────────────────────────────────────────────────────────────
-- 5. Aggiunge colonne pagamento alle prenotazioni
-- ─────────────────────────────────────────────────────────────────
ALTER TABLE blablacar.prenotazioni
    ADD COLUMN IF NOT EXISTS pagato    BOOLEAN NOT NULL DEFAULT FALSE;

-- ─────────────────────────────────────────────────────────────────
-- 7. Traccia se l'autista ha già incassato (solo a viaggio completato)
-- ─────────────────────────────────────────────────────────────────
ALTER TABLE blablacar.prenotazioni
    ADD COLUMN IF NOT EXISTS incassato BOOLEAN NOT NULL DEFAULT FALSE;

-- ─────────────────────────────────────────────────────────────────
-- 6. Link di navigazione nelle notifiche
-- ─────────────────────────────────────────────────────────────────
ALTER TABLE blablacar.notifications
    ADD COLUMN IF NOT EXISTS link VARCHAR(100) DEFAULT NULL;
