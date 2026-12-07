import type { Role } from '../types';

/** Where each role lands after signing in. */
export function homeFor(role: Role): string {
  switch (role) {
    case 'TECH_ADMIN':
      return '/admin';
    case 'IT_AGENT':
      return '/monitoring';
    default:
      return '/';
  }
}
