import 'server-only'
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import { PGlite } from '@electric-sql/pglite'
import postgres from 'postgres'
import * as schema from './schema'
import { cleanDatabaseUrl } from './url.mjs'

export type DB = PostgresJsDatabase<typeof schema>

/** Local folder for the embedded database used when DATABASE_URL is not set. */
export const LOCAL_DB_DIR = './.data/pglite'

const cache = globalThis as unknown as { __santaDb?: DB }

function create(): DB {
  const url = process.env.DATABASE_URL
  if (url) {
    // `prepare: false` keeps it compatible with pooled (PgBouncer) connections such as Neon's.
    const client = postgres(cleanDatabaseUrl(url), { prepare: false, max: process.env.VERCEL ? 1 : 10 })
    return drizzlePostgres(client, { schema })
  }
  if (process.env.VERCEL || process.env.NODE_ENV === 'production' && !process.env.ALLOW_LOCAL_DB) {
    throw new Error('DATABASE_URL is not set. Add a Postgres database (for example Neon) and set DATABASE_URL.')
  }
  return drizzlePglite(new PGlite(LOCAL_DB_DIR), { schema }) as unknown as DB
}

export function getDb(): DB {
  cache.__santaDb ??= create()
  return cache.__santaDb
}

/** Lazily connects on first use, so importing this module never opens a connection. */
export const db = new Proxy({} as DB, {
  get(_target, prop) {
    const real = getDb()
    const value = Reflect.get(real, prop, real)
    return typeof value === 'function' ? value.bind(real) : value
  },
})

export { schema }
