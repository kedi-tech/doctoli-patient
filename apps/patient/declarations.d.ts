/**
 * Metro resolves CSS on web, but TypeScript has no notion of it. These two
 * declarations exist so that `npm run typecheck` reports real problems rather
 * than the same two unresolvable stylesheet imports every run — a gate nobody
 * can get to zero is a gate nobody reads.
 */

declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}

declare module '*.css';
