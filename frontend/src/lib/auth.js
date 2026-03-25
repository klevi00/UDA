const TOKEN_KEY = "bbu_token";
const ROLE_KEY  = "bbu_role";

export const saveSession  = (token, role) => { localStorage.setItem(TOKEN_KEY, token); localStorage.setItem(ROLE_KEY, role); };
export const clearSession = () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(ROLE_KEY); };
export const getToken     = () => localStorage.getItem(TOKEN_KEY) || "";
export const getRole      = () => localStorage.getItem(ROLE_KEY)  || "";
export const isLoggedIn   = () => Boolean(getToken() && getRole());
