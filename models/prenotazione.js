class Prenotazione {
    constructor(d = {}) {
        this.idPasseggero         = d.id_passeggero || null;
        this.idViaggio            = d.id_viaggio || null;
        this.dataOraPrenotazione  = d.data_ora_prenotazione || null;
        this.stato                = d.stato || 'inElaborazione';
        // join
        this.cittaPartenza        = d.citta_partenza || null;
        this.cittaDestinazione    = d.citta_destinazione || null;
        this.dataOraPartenza      = d.data_ora_partenza || null;
        this.costo                = d.costo || null;
        this.tempo                = d.tempo || null;
        this.statoCorsac          = d.stato_corsa || null;
        this.autistaNome          = d.autista_nome || null;
        this.autistaCognome       = d.autista_cognome || null;
        this.idAutista            = d.id_autista || null;
        // passeggero info (per vista autista)
        this.nome                 = d.nome || null;
        this.cognome              = d.cognome || null;
        this.numeroTelefono       = d.numero_telefono || null;
        this.email                = d.email || null;
    }
    toJSON() {
        return {
            idPasseggero: this.idPasseggero, idViaggio: this.idViaggio,
            dataOraPrenotazione: this.dataOraPrenotazione, stato: this.stato,
            cittaPartenza: this.cittaPartenza, cittaDestinazione: this.cittaDestinazione,
            dataOraPartenza: this.dataOraPartenza, costo: this.costo, tempo: this.tempo,
            statoCorsac: this.statoCorsac, autistaNome: this.autistaNome, autistaCognome: this.autistaCognome,
            idAutista: this.idAutista, nome: this.nome, cognome: this.cognome,
            numeroTelefono: this.numeroTelefono, email: this.email
        };
    }
    static fromDatabaseRow(row) { return new Prenotazione(row); }
}
module.exports = Prenotazione;
