class Viaggio {
    constructor(d = {}) {
        this.id                 = d.id || null;
        this.cittaPartenza      = d.citta_partenza || null;
        this.cittaDestinazione  = d.citta_destinazione || null;
        this.dataOraPartenza    = d.data_ora_partenza || null;
        this.costo              = d.costo || 0;
        this.tempo              = d.tempo || 0;
        this.idAutista          = d.id_autista || null;
        this.maxPasseggeri      = d.max_passeggeri || 4;
        this.pieno              = d.pieno || false;
        this.statoCorsac        = d.stato_corsa || 'scheduled';
        // campi join
        this.autistaNome        = d.autista_nome || null;
        this.autistaCognome     = d.autista_cognome || null;
        this.autistaTelefono    = d.autista_telefono || null;
        this.fotografia         = d.fotografia || null;
        this.mediaValutazione   = d.media_valutazione ? parseFloat(d.media_valutazione).toFixed(1) : null;
        this.numeroRecensioni   = d.numero_recensioni ? parseInt(d.numero_recensioni) : 0;
        this.passeggeriAccettati = d.passeggeri_accettati ? parseInt(d.passeggeri_accettati) : null;
        this.postiDisponibili   = (this.maxPasseggeri - (this.passeggeriAccettati || 0));
    }
    toJSON() {
        return {
            id: this.id, cittaPartenza: this.cittaPartenza, cittaDestinazione: this.cittaDestinazione,
            dataOraPartenza: this.dataOraPartenza, costo: this.costo, tempo: this.tempo,
            idAutista: this.idAutista, maxPasseggeri: this.maxPasseggeri,
            pieno: this.pieno, statoCorsac: this.statoCorsac,
            autistaNome: this.autistaNome, autistaCognome: this.autistaCognome,
            autistaTelefono: this.autistaTelefono, fotografia: this.fotografia,
            mediaValutazione: this.mediaValutazione, numeroRecensioni: this.numeroRecensioni,
            passeggeriAccettati: this.passeggeriAccettati, postiDisponibili: this.postiDisponibili
        };
    }
    static fromDatabaseRow(row) { return new Viaggio(row); }
}
module.exports = Viaggio;
