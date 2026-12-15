// Some hosts hand out Prisma-style connection strings with options such as
// ?pgbouncer=true. The postgres.js driver would forward unknown options to the
// server as settings, which the server rejects, so drop those few.
// (sslmode and channel_binding are understood by the driver and kept.)
const DROP = ['pgbouncer', 'connection_limit', 'pool_timeout', 'schema']

/** @param {string} raw */
export function cleanDatabaseUrl(raw) {
  try {
    const url = new URL(raw)
    for (const key of DROP) url.searchParams.delete(key)
    return url.toString()
  } catch {
    return raw
  }
}
