import { post, type User } from './api.ts';

const key = (u: User) => `hs-tutorial-${u.id}`;
/** True until this person has finished or skipped the tutorial. Shared demo accounts are remembered by the browser only. */
export const needsTutorial = (u: User) => !u.tutorialDone && !localStorage.getItem(key(u));
export function tutorialSeen(u: User) {
  localStorage.setItem(key(u), '1');
  post('/auth/tutorial').catch(() => {});
}
