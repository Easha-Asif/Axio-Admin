/**
 * Not just "token": the creator portal uses that name, and on localhost cookies are
 * shared between ports, so signing in to one app would open the other's pages.
 */
export const SESSION_COOKIE = "admin_token";
