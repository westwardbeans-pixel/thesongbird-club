// Read a Netlify environment variable. Netlify.env is the platform's own lookup;
// process.env is the fallback (local dev and older runtimes).
export function env(name) {
  try {
    const v = globalThis.Netlify?.env?.get(name);
    if (v) return v;
  } catch {}
  return process.env[name];
}
