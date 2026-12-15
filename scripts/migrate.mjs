// Applies the SQL migrations in ./drizzle to the database.
// Uses DATABASE_URL when set; otherwise the embedded local database in ./.data
import { existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { cleanDatabaseUrl } from '../src/db/url.mjs'

const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url))
const url = process.env.DATABASE_URL

if (process.env.VERCEL && !process.env.BETTER_AUTH_SECRET) {
  console.error('✗ BETTER_AUTH_SECRET is not set. Add it under Vercel → Settings → Environment Variables (any long random string) and redeploy.')
  process.exit(1)
}

if (url) {
  const { default: postgres } = await import('postgres')
  const { drizzle } = await import('drizzle-orm/postgres-js')
  const { migrate } = await import('drizzle-orm/postgres-js/migrator')
  const client = postgres(cleanDatabaseUrl(url), { max: 1, prepare: false, onnotice: () => {} })
  await migrate(drizzle(client), { migrationsFolder })
  await client.end()
  console.log('✓ Database migrations applied')
} else if (process.env.VERCEL) {
  console.error('✗ DATABASE_URL is not set. Connect a Postgres database (Vercel → Storage → Neon) and redeploy.')
  process.exit(1)
} else {
  const { PGlite } = await import('@electric-sql/pglite')
  const { drizzle } = await import('drizzle-orm/pglite')
  const { migrate } = await import('drizzle-orm/pglite/migrator')
  if (!existsSync('./.data')) mkdirSync('./.data', { recursive: true })
  const client = new PGlite('./.data/pglite')
  await migrate(drizzle(client), { migrationsFolder })
  await client.close()
  console.log('✓ Local database ready (./.data/pglite)')
}
