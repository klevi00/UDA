class Autista {
    constructor(d = {}) {
        this.id                   = d.id || null;
        this.nome                 = d.nome || '';
        this.cognome              = d.cognome || '';
        this.dataNascita          = d.data_nascita || null;
        this.numeroPatente        = d.numero_patente || '';
        this.scadenzaPatente      = d.scadenza_patente || null;
        this.casaAutomobilistica  = d.casa_automobilistica || '';
        this.modello              = d.modello || '';
        this.targa                = d.targa || '';
        this.annoImmatricolazione = d.anno_immatricolazione || null;
        this.numeroTelefono       = d.numero_telefono || '';
        this.email                = d.email || '';
        this.fotografia              = d.fotografia || '';
        this.role                    = d.role || 'Autista';
        this.accettazioneAutomatica  = d.accettazione_automatica || false;
    }
    toJSON() {
        return {
            id: this.id, nome: this.nome, cognome: this.cognome,
            dataNascita: this.dataNascita, numeroPatente: this.numeroPatente,
            scadenzaPatente: this.scadenzaPatente, casaAutomobilistica: this.casaAutomobilistica,
            modello: this.modello, targa: this.targa, annoImmatricolazione: this.annoImmatricolazione,
            numeroTelefono: this.numeroTelefono, email: this.email, fotografia: this.fotografia,
            role: this.role, accettazioneAutomatica: this.accettazioneAutomatica
        };
    }
    static fromDatabaseRow(row) { return new Autista(row); }
}
module.exports = Autista;
