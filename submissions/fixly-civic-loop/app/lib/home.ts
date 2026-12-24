import type { Role } from "./server/auth";

/** Where a signed-in person lands: their own account area. */
export const accountHome = (role: Role) => (role === "admin" ? "/admin" : role === "department" ? "/dashboard" : "/mine");
/** The logo links here: the public landing page, even for someone who is signed in. */
export const LANDING = "/?landing";
