# BlaBlaCar Urban

Piattaforma di carpooling urbano/interurbano ispirata a BlaBlaCar, sviluppata con un'architettura client-server. Permette a passeggeri di cercare e prenotare passaggi, ad autisti di pubblicare viaggi e gestire prenotazioni, e ad amministratori di monitorare l'intera piattaforma.

---

## Stack tecnologico

| Layer | Tecnologie |
|---|---|
| **Frontend** | React 18.3.1, Vite 5, React Router DOM v6, Leaflet / react-leaflet v4 |
| **Backend** | Node.js, Express 4 |
| **Database** | PostgreSQL (schema `blablacar`) |
| **Auth** | JWT (jsonwebtoken) + bcrypt per le password |
| **Sicurezza** | Helmet, express-rate-limit, RBAC basato su permessi |
| **Mappa** | Leaflet con tile CartoDB Dark Matter, geocoding Nominatim (OpenStreetMap) |
| **PDF** | PDFKit (export storico transazioni) |
| **Upload** | Multer (foto profilo autisti) |

---

## Architettura

```
├── index.js                  # Entry point Express, registra tutti i router
├── db.js                     # Pool PostgreSQL
├── db.env                    # Variabili d'ambiente (DB, JWT_SECRET, PORT)
├── schema_completo.sql       # DDL completo del database
├── seed.sql                  # Dati di esempio (utenti, viaggi, prenotazioni...)
│
├── routes/                   # Definizione endpoint HTTP
├── controllers/              # Business logic
├── models/                   # Query SQL e logica di dominio
├── middleware/
│   ├── token.js              # Verifica JWT
│   ├── rbacMiddleware.js     # Controllo permessi per ruolo
│   └── validate.js           # Validazione campi obbligatori
├── config/
│   └── roles.json            # Mappa ruolo → lista permessi
│
└── frontend/
    └── src/
        ├── App.jsx            # Router React + guardie di rotta
        ├── components/
        │   ├── AppShell.jsx   # Layout topbar, notifiche, logout
        │   ├── TripMap.jsx    # Mappa Leaflet con geocoding e rotte
        │   └── UI.jsx         # Componenti riutilizzabili (Spinner, Badge, Stars…)
        ├── pages/
        │   ├── LoginPage.jsx
        │   ├── RegisterPage.jsx
        │   └── app/           # Pagine protette per ruolo
        └── lib/
            ├── api.js         # Wrapper Axios verso il backend
            └── auth.js        # JWT da/verso localStorage
```

---

## Ruoli e permessi

Il sistema RBAC prevede tre ruoli, ciascuno con un set di permessi definito in `config/roles.json`.

| Ruolo | Accesso |
|---|---|
| **Passeggero** | Cerca viaggi, prenota, gestisce prenotazioni, portafoglio, feedback autisti, chat |
| **Autista** | Crea e gestisce viaggi, accetta/rifiuta prenotazioni, gestisce lifecycle corsa, portafoglio, feedback passeggeri, chat |
| **Admin** | Tutto + pannello amministrativo, analytics globali, gestione utenti |

---

## Funzionalità

### Autenticazione
- Registrazione separata per passeggeri e autisti (con dati specifici del ruolo: patente, veicolo, carta d'identità)
- Login con email e password, risposta con JWT
- Sessione mantenuta in localStorage; scadenza automatica

### Dashboard (tutti i ruoli)
- Statistiche personalizzate: viaggi totali, guadagno/spesa, valutazione media, città visitate
- Grafici a barre mensili (viaggi e importi)
- Mappa "città visitate" con pill proporzionali alla frequenza

### Ricerca e prenotazione viaggi (Passeggero)
- Ricerca per città di partenza, destinazione e data
- Card viaggio con autista, prezzo, posti disponibili e stato
- Mappa interattiva per ogni viaggio con:
  - Marker personalizzati per partenza/arrivo
  - Linea tratteggiata della rotta stimata
  - Distanza in linea d'aria calcolata con formula di Haversine
  - Tile dark CartoDB + geocoding Nominatim (bias italiano)
- Prenotazione con un click; gestione lista d'attesa se il viaggio è pieno

### Gestione prenotazioni (Passeggero)
- Elenco prenotazioni con stato (`inElaborazione`, `accettata`, `rifiutata`)
- Annullamento prenotazione
- Pagamento dal portafoglio virtuale per i viaggi completati

### Gestione viaggi (Autista)
- Creazione viaggio (città, data/ora, costo, durata, posti massimi)
- Elenco viaggi propri con filtro per stato
- Accettazione/rifiuto manuale delle prenotazioni (oppure accettazione automatica)
- Lifecycle della corsa: `scheduled → boarding → started → completed` (o `cancelled`)
- Incasso automatico dei pagamenti al completamento

### Portafoglio virtuale (tutti i ruoli)
- Visualizzazione saldo corrente
- Ricarica manuale
- Storico transazioni (ricariche, pagamenti, rimborsi, incassi)
- Export PDF dello storico (`/analytics/storia-pdf`)

### Chat in-app
- Chat per viaggio tra autista e passeggeri prenotati
- Accesso diretto dalla notifica o dalla lista prenotazioni
- Messaggi ordinati cronologicamente, con nome mittente e timestamp

### Feedback e valutazioni
- Passeggero valuta l'autista (1–5 stelle + commento) dopo un viaggio completato
- Autista valuta i passeggeri
- Valutazione media visibile in dashboard e profilo

### Notifiche
- Sistema notifiche in-app (campanella nel topbar con badge contatore)
- Dropdown con elenco notifiche, link contestuale, marcatura letto
- Generazione automatica di notifiche per: nuova prenotazione, cambio stato, messaggi, pagamenti

### Profilo utente
- Visualizzazione e modifica dati personali
- Upload foto profilo (autisti)
- Visualizzazione permessi del ruolo corrente

### Pannello Admin
- Statistiche globali della piattaforma (overview)
- Gestione utenti (autisti e passeggeri)
- Accesso a tutte le risorse

---

## Database

Lo schema PostgreSQL risiede nel file [schema_completo.sql](schema_completo.sql) sotto lo schema `blablacar`.

| Tabella | Descrizione |
|---|---|
| `autisti` | Dati autisti: anagrafica, veicolo, patente, credenziali |
| `passeggeri` | Dati passeggeri: anagrafica, carta d'identità, credenziali |
| `admins` | Credenziali amministratori |
| `viaggi` | Corse: città, data, costo, posti, stato (`scheduled/boarding/started/completed/cancelled`) |
| `prenotazioni` | Relazione passeggero↔viaggio con stato (`inElaborazione/accettata/rifiutata`) e flag pagamento |
| `waitlist` | Lista d'attesa per viaggi pieni |
| `feedback_autista` | Valutazioni passeggero → autista |
| `feedback_passeggero` | Valutazioni autista → passeggero |
| `notifications` | Notifiche per ogni utente (user_id + role) |
| `messaggi` | Chat per viaggio |
| `portafoglio` | Saldo per utente/ruolo |
| `transazioni` | Storico movimenti portafoglio |

Indici ottimizzati su: ricerca viaggi, prenotazioni per viaggio, feedback, notifiche, waitlist, messaggi e transazioni.

---

## API REST

Base URL: `http://localhost:3000`

| Metodo | Endpoint | Ruolo | Descrizione |
|---|---|---|---|
| POST | `/login` | tutti | Login, ritorna JWT |
| POST | `/passeggeri` | — | Registrazione passeggero |
| POST | `/autisti` | — | Registrazione autista |
| GET | `/viaggi/search` | tutti | Ricerca viaggi con filtri |
| GET | `/viaggi/mine` | Autista | Viaggi dell'autista corrente |
| POST | `/viaggi` | Autista | Crea nuovo viaggio |
| PUT | `/viaggi/:id` | Autista | Modifica viaggio |
| DELETE | `/viaggi/:id` | Autista | Elimina viaggio |
| GET | `/prenotazioni/mine` | Passeggero | Mie prenotazioni |
| POST | `/prenotazioni` | Passeggero | Prenota un viaggio |
| PATCH | `/prenotazioni/viaggio/:idV/passeggero/:idP` | Autista | Accetta/rifiuta prenotazione |
| DELETE | `/prenotazioni/:idViaggio` | Passeggero | Cancella prenotazione |
| PATCH | `/lifecycle/:idViaggio/status` | Autista | Cambia stato corsa |
| POST | `/lifecycle/:idViaggio/waitlist` | Passeggero | Entra in lista d'attesa |
| GET | `/portafoglio/me` | tutti | Saldo e storico |
| POST | `/portafoglio/ricarica` | tutti | Ricarica portafoglio |
| GET | `/feedback` | tutti | Feedback ricevuti/inviati |
| POST | `/feedback/autista` | Passeggero | Valuta autista |
| POST | `/feedback/passeggero` | Autista | Valuta passeggero |
| GET | `/notifications` | tutti | Lista notifiche |
| PATCH | `/notifications/:id/read` | tutti | Segna come letta |
| GET | `/chat/:idViaggio` | tutti | Messaggi del viaggio |
| POST | `/chat/:idViaggio` | tutti | Invia messaggio |
| GET | `/analytics/my-stats` | tutti | Statistiche personali |
| GET | `/analytics/overview` | Admin | Statistiche globali |
| GET | `/analytics/storia-pdf` | tutti | Export PDF transazioni |

---

## Avvio del progetto

### Prerequisiti
- Node.js ≥ 18
- PostgreSQL ≥ 14

### 1. Database

```bash
psql -U postgres -c "CREATE DATABASE blablacar;"
psql -U postgres -d blablacar -f schema_completo.sql
psql -U postgres -d blablacar -f seed.sql   # dati di esempio (opzionale)
```

### 2. Backend

```bash
# Configura le variabili d'ambiente
cp db.env.example db.env   # oppure modifica db.env direttamente

# db.env deve contenere:
# DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, JWT_SECRET, PORT

npm install
npm run dev       # development con nodemon
# oppure
npm start         # production
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev       # development server su http://localhost:5173
# oppure
npm run build     # build di produzione in frontend/dist/
```

### Credenziali di esempio (seed.sql)

Tutti gli utenti del seed hanno password: `Password123!`

| Ruolo | Email |
|---|---|
| Admin | admin@blablacar.it |
| Autista | marco.rossi@email.it |
| Passeggero | sofia.ferrari@email.it |

---

## Struttura delle rotte frontend

| Percorso | Componente | Accesso |
|---|---|---|
| `/login` | LoginPage | pubblico |
| `/register` | RegisterPage | pubblico |
| `/app/dashboard` | DashboardPage | tutti |
| `/app/trips` | TripsPage | tutti |
| `/app/my-trips` | MyTripsPage | Autista, Admin |
| `/app/bookings` | BookingsPage | Passeggero, Admin |
| `/app/feedback` | FeedbackPage | tutti |
| `/app/chat` | ChatPage | tutti |
| `/app/wallet` | WalletPage | tutti |
| `/app/profile` | ProfilePage | tutti |
| `/app/admin` | AdminPage | Admin |
