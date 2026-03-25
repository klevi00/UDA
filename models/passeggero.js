class Passeggero {
    constructor(d = {}) {
        this.id                        = d.id || null;
        this.nome                      = d.nome || '';
        this.cognome                   = d.cognome || '';
        this.numeroSerieCartaIdentita  = d.numero_serie_carta_identita || '';
        this.numeroTelefono            = d.numero_telefono || '';
        this.email                     = d.email || '';
        this.role                      = d.role || 'Passeggero';
    }
    toJSON() {
        return {
            id: this.id, nome: this.nome, cognome: this.cognome,
            numeroSerieCartaIdentita: this.numeroSerieCartaIdentita,
            numeroTelefono: this.numeroTelefono, email: this.email, role: this.role
        };
    }
    static fromDatabaseRow(row) { return new Passeggero(row); }
}
module.exports = Passeggero;
