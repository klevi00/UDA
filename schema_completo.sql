-- ═══════════════════════════════════════════════════════════════════
-- BlaBlaCar Urban – Schema completo del database
-- Eseguire con: psql -U postgres -d blablacar -f schema_completo.sql
-- ═══════════════════════════════════════════════════════════════════

CREATE SCHEMA IF NOT EXISTS blablacar;

-- ─────────────────────────────
-- AUTISTI
-- ─────────────────────────────
CREATE TABLE blablacar.autisti (
    id                        SERIAL PRIMARY KEY,
    nome                      VARCHAR(15)  NOT NULL,
    cognome                   VARCHAR(15)  NOT NULL,
    data_nascita              DATE         NOT NULL,
    numero_patente            VARCHAR(12)  NOT NULL,
    scadenza_patente          DATE         NOT NULL,
    casa_automobilistica      VARCHAR(20)  NOT NULL,
    modello                   VARCHAR(20)  NOT NULL,
    targa                     VARCHAR(7)   NOT NULL UNIQUE,
    anno_immatricolazione     INT          NOT NULL,
    numero_telefono           VARCHAR(20)  NOT NULL,
    email                     VARCHAR(50)  NOT NULL UNIQUE,
    password                  VARCHAR(255) NOT NULL,
    fotografia                VARCHAR(255) NOT NULL DEFAULT '',
    role                      VARCHAR(20)  NOT NULL DEFAULT 'Autista',
    accettazione_automatica   BOOLEAN      NOT NULL DEFAULT FALSE
);

-- ─────────────────────────────
-- PASSEGGERI
-- ─────────────────────────────
CREATE TABLE blablacar.passeggeri (
    id                           SERIAL PRIMARY KEY,
    nome                         VARCHAR(20)  NOT NULL,
    cognome                      VARCHAR(20)  NOT NULL,
    numero_serie_carta_identita  VARCHAR(9)   NOT NULL UNIQUE,
    numero_telefono              VARCHAR(20)  NOT NULL,
    email                        VARCHAR(50)  NOT NULL UNIQUE,
    password                     VARCHAR(255) NOT NULL,
    role                         VARCHAR(20)  NOT NULL DEFAULT 'Passeggero'
);

-- ─────────────────────────────
-- ADMINS
-- ─────────────────────────────
CREATE TABLE blablacar.admins (
    id       SERIAL PRIMARY KEY,
    email    VARCHAR(50)  NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    nome     VARCHAR(30),
    cognome  VARCHAR(30),
    role     VARCHAR(20)  NOT NULL DEFAULT 'Admin'
);

-- ─────────────────────────────
-- VIAGGI
-- ─────────────────────────────
CREATE TABLE blablacar.viaggi (
    id                  SERIAL PRIMARY KEY,
    citta_partenza      VARCHAR(255) NOT NULL,
    citta_destinazione  VARCHAR(255) NOT NULL,
    data_ora_partenza   TIMESTAMP    NOT NULL,
    costo               FLOAT        NOT NULL,
    tempo               INT          NOT NULL,
    id_autista          INT          NOT NULL REFERENCES blablacar.autisti(id),
    max_passeggeri      INT          NOT NULL DEFAULT 4 CHECK (max_passeggeri BETWEEN 1 AND 8),
    pieno               BOOLEAN      NOT NULL DEFAULT FALSE,
    stato_corsa         VARCHAR(20)  NOT NULL DEFAULT 'scheduled'
                            CHECK (stato_corsa IN ('scheduled', 'boarding', 'started', 'completed', 'cancelled'))
);

-- ─────────────────────────────
-- PRENOTAZIONI
-- ─────────────────────────────
CREATE TABLE blablacar.prenotazioni (
    id_passeggero         INT       NOT NULL REFERENCES blablacar.passeggeri(id),
    id_viaggio            INT       NOT NULL REFERENCES blablacar.viaggi(id),
    data_ora_prenotazione TIMESTAMP NOT NULL DEFAULT NOW(),
    stato                 VARCHAR(20) NOT NULL DEFAULT 'inElaborazione'
                              CHECK (stato IN ('accettata', 'rifiutata', 'inElaborazione')),
    pagato                BOOLEAN   NOT NULL DEFAULT FALSE,
    incassato             BOOLEAN   NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id_passeggero, id_viaggio)
);

-- ─────────────────────────────
-- WAITLIST
-- ─────────────────────────────
CREATE TABLE blablacar.waitlist (
    id_viaggio    INT NOT NULL REFERENCES blablacar.viaggi(id)     ON DELETE CASCADE,
    id_passeggero INT NOT NULL REFERENCES blablacar.passeggeri(id) ON DELETE CASCADE,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id_viaggio, id_passeggero)
);

-- ─────────────────────────────
-- FEEDBACK AUTISTA
-- (passeggero valuta autista)
-- ─────────────────────────────
CREATE TABLE blablacar.feedback_autista (
    id            SERIAL PRIMARY KEY,
    id_autista    INT NOT NULL REFERENCES blablacar.autisti(id),
    id_passeggero INT NOT NULL REFERENCES blablacar.passeggeri(id),
    valutazione   INT NOT NULL CHECK (valutazione BETWEEN 1 AND 5),
    giudizio      VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (id_autista, id_passeggero)
);

-- ─────────────────────────────
-- FEEDBACK PASSEGGERO
-- (autista valuta passeggero)
-- ─────────────────────────────
CREATE TABLE blablacar.feedback_passeggero (
    id            SERIAL PRIMARY KEY,
    id_autista    INT NOT NULL REFERENCES blablacar.autisti(id),
    id_passeggero INT NOT NULL REFERENCES blablacar.passeggeri(id),
    valutazione   INT NOT NULL CHECK (valutazione BETWEEN 1 AND 5),
    giudizio      VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (id_autista, id_passeggero)
);

-- ─────────────────────────────
-- NOTIFICHE
-- ─────────────────────────────
CREATE TABLE blablacar.notifications (
    id         SERIAL PRIMARY KEY,
    user_id    INT          NOT NULL,
    role       VARCHAR(20)  NOT NULL,
    title      VARCHAR(100) NOT NULL,
    body       TEXT         NOT NULL,
    read       BOOLEAN      NOT NULL DEFAULT FALSE,
    link       VARCHAR(100)          DEFAULT NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────
-- MESSAGGI CHAT
-- ─────────────────────────────
CREATE TABLE blablacar.messaggi (
    id              SERIAL PRIMARY KEY,
    id_viaggio      INT         NOT NULL REFERENCES blablacar.viaggi(id) ON DELETE CASCADE,
    id_mittente     INT         NOT NULL,
    ruolo_mittente  VARCHAR(20) NOT NULL CHECK (ruolo_mittente IN ('Autista','Passeggero')),
    nome_mittente   VARCHAR(50) NOT NULL,
    testo           TEXT        NOT NULL,
    created_at      TIMESTAMP   NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────
-- PORTAFOGLIO VIRTUALE
-- ─────────────────────────────
CREATE TABLE blablacar.portafoglio (
    id_utente   INT         NOT NULL,
    ruolo       VARCHAR(20) NOT NULL,
    saldo       FLOAT       NOT NULL DEFAULT 0,
    updated_at  TIMESTAMP   NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id_utente, ruolo)
);

-- ─────────────────────────────
-- STORICO TRANSAZIONI
-- ─────────────────────────────
CREATE TABLE blablacar.transazioni (
    id          SERIAL PRIMARY KEY,
    id_utente   INT         NOT NULL,
    ruolo       VARCHAR(20) NOT NULL,
    tipo        VARCHAR(30) NOT NULL
                    CHECK (tipo IN ('ricarica', 'pagamento', 'rimborso', 'incasso')),
    importo     FLOAT       NOT NULL,
    descrizione TEXT,
    id_viaggio  INT REFERENCES blablacar.viaggi(id) ON DELETE SET NULL,
    created_at  TIMESTAMP   NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────
-- INDICI
-- ─────────────────────────────
CREATE INDEX IF NOT EXISTS idx_viaggi_search
    ON blablacar.viaggi (data_ora_partenza, pieno, citta_partenza, citta_destinazione);

CREATE INDEX IF NOT EXISTS idx_prenotazioni_viaggio_stato
    ON blablacar.prenotazioni (id_viaggio, stato);

CREATE INDEX IF NOT EXISTS idx_feedback_autista_lookup
    ON blablacar.feedback_autista (id_autista);

CREATE INDEX IF NOT EXISTS idx_feedback_passeggero_lookup
    ON blablacar.feedback_passeggero (id_passeggero);

CREATE INDEX IF NOT EXISTS idx_notifications_user
    ON blablacar.notifications (user_id, role, read);

CREATE INDEX IF NOT EXISTS idx_waitlist_viaggio
    ON blablacar.waitlist (id_viaggio, created_at);

CREATE INDEX IF NOT EXISTS idx_messaggi_viaggio
    ON blablacar.messaggi (id_viaggio, created_at);

CREATE INDEX IF NOT EXISTS idx_transazioni_user
    ON blablacar.transazioni (id_utente, ruolo, created_at DESC);
