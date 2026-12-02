import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from './generated/prisma/client.ts'

const databaseUrl = process.env.DATABASE_URL
const adapter = new PrismaBetterSqlite3({ url: databaseUrl.replace('file:', '') })

export const testDatabase = new PrismaClient({ adapter })
