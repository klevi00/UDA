const rolesData = require('../config/roles.json');

class Permissions {
    constructor() { this.roles = rolesData.roles; }
    getPermissionsByRoleName(name) {
        const r = this.roles.find(r => r.name.toLowerCase() === name.toLowerCase());
        return r ? r.permissions : [];
    }
}

module.exports = Permissions;
