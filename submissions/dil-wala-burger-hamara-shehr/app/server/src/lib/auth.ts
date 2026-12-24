import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { Role } from '../../../shared/rules.ts';
import { config } from '../config.ts';
import { get, run, type Row } from '../db.ts';
import { HttpError, forbidden } from './errors.ts';

declare global {
  namespace Express {
    interface Request {
      user?: { id: number; role: Role; department_id: number | null } & Row;
    }
  }
}
const COOKIE = 'hs_session';
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: config.secureCookie, path: '/' } as const;

export function startSession(res: Response, user: Row) {
  const token = jwt.sign({ v: user.token_version }, config.jwtSecret, { subject: String(user.id), expiresIn: '7d', algorithm: 'HS256' });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: 7 * 86_400_000 });
}
export function endSession(res: Response) {
  res.clearCookie(COOKIE, cookieOptions);
}

/**
 * Loads the account on every request, so role changes and suspensions apply immediately.
 * Demo accounts share a published password, so they stop working as soon as DEMO_MODE is off.
 */
export function loadUser(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try {
      const p = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }) as jwt.JwtPayload;
      const u = get('SELECT id, name, email, role, department_id, area_id, active, is_demo, token_version, created_at, last_active_at, tutorial_at FROM users WHERE id = ?', Number(p.sub));
      if (u?.active && u.token_version === p.v && !(u.is_demo && !config.demoMode)) {
        req.user = u as Request['user'];
        if (Date.now() - u.last_active_at > 3_600_000) run('UPDATE users SET last_active_at = ? WHERE id = ?', Date.now(), u.id);
      }
    } catch {
      // An expired or altered token is treated as signed out.
    }
  }
  next();
}

export const requireAuth = (req: Request, _res: Response, next: NextFunction) =>
  next(req.user ? undefined : new HttpError(401, 'Please sign in to continue.'));

export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) =>
  next(!req.user ? new HttpError(401, 'Please sign in to continue.') : roles.includes(req.user.role) ? undefined : forbidden());
