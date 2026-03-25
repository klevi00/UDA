class Feedback {
    constructor(d = {}) {
        this.id               = d.id || null;
        this.idAutista        = d.id_autista || null;
        this.idPasseggero     = d.id_passeggero || null;
        this.valutazione      = d.valutazione || null;
        this.giudizio         = d.giudizio || '';
        this.createdAt        = d.created_at || null;
        // join
        this.autistaNome      = d.autista_nome || null;
        this.autistaCognome   = d.autista_cognome || null;
        this.passeggeroNome   = d.passeggero_nome || null;
        this.passeggeroCognome = d.passeggero_cognome || null;
    }
    toJSON() {
        return {
            id: this.id, idAutista: this.idAutista, idPasseggero: this.idPasseggero,
            valutazione: this.valutazione, giudizio: this.giudizio, createdAt: this.createdAt,
            autistaNome: this.autistaNome, autistaCognome: this.autistaCognome,
            passeggeroNome: this.passeggeroNome, passeggeroCognome: this.passeggeroCognome
        };
    }
    static fromDatabaseRow(row) { return new Feedback(row); }
}
module.exports = Feedback;
