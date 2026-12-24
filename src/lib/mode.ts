/*
 * Entry mode — determined once at module load from the URL path.
 *
 * /observatory/* boots into Inner Planets view + Stargazer with no cinematic,
 * and suppresses solar-system-scale elements like the Oort Cloud.
 *
 * A build made with VITE_OBSERVATORY=1 is the Observatory at any address, so a
 * preview copy can sit in its own folder.
 */

export const OBSERVATORY_MODE: boolean =
  import.meta.env.VITE_OBSERVATORY === '1'
  || (typeof window !== 'undefined' && window.location.pathname.startsWith('/observatory'));
