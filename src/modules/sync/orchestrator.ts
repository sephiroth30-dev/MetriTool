import { prisma } from '@/lib/prisma'
import { metaConnector } from '@/connectors/meta.connector'
import { tiktokConnector } from '@/connectors/tiktok.connector'
import { AdsConnector } from '@/connectors/types'
import { encrypt } from '@/lib/crypto'
import { logger } from '@/lib/logger'
import { AppError } from '@/lib/errors'

const CONNECTORS: AdsConnector[] = [metaConnector, tiktokConnector]
const REFETCH_DAYS = 14
const CHUNK_DAYS = 30

// suppress unused import warning
void encrypt

function chunkDateRange(from: Date, to: Date): Array<{ from: Date; to: Date }> {
  const chunks = []
  const current = new Date(from)
  while (current < to) {
    const end = new Date(current)
    end.setDate(end.getDate() + CHUNK_DAYS - 1)
    if (end > to) end.setTime(to.getTime())
    chunks.push({ from: new Date(current), to: new Date(end) })
    current.setDate(current.getDate() + CHUNK_DAYS)
  }
  return chunks
}

export async function runSync(): Promise<string> {
  // Lock check
  const oneMinAgo = new Date(Date.now() - 10 * 60 * 1000)
  const running = await prisma.syncRun.findFirst({
    where: { status: 'RUNNING', startedAt: { gte: oneMinAgo } },
  })
  if (running) throw new AppError('SYNC_LOCKED', 'A sync is already in progress', 409)

  const syncRun = await prisma.syncRun.create({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: { status: 'RUNNING', detailsJson: {} as any },
  })

  // Run async without blocking response
  syncInBackground(syncRun.id).catch(err => {
    logger.error('Sync background error', { err: err.message, syncRunId: syncRun.id })
  })

  return syncRun.id
}

async function syncInBackground(syncRunId: string) {
  const details: Record<string, unknown> = {}
  let hasError = false

  try {
    for (const connector of CONNECTORS) {
      const connections = await prisma.connection.findMany({
        where: { platform: connector.platform, status: { in: ['ACTIVE', 'EXPIRING'] } },
      })

      for (const conn of connections) {
        try {
          // Check token expiry
          if (conn.expiresAt) {
            const tenDaysFromNow = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
            if (conn.expiresAt < tenDaysFromNow && conn.status !== 'EXPIRING') {
              await prisma.connection.update({
                where: { id: conn.id },
                data: { status: 'EXPIRING' },
              })
            }
          }

          const connType = {
            id: conn.id,
            platform: conn.platform,
            externalUserId: conn.externalUserId,
            accessToken: conn.accessToken,
            refreshToken: conn.refreshToken,
            expiresAt: conn.expiresAt,
            status: conn.status,
          }

          const accounts = await prisma.adAccount.findMany({
            where: { connectionId: conn.id },
            select: { id: true, externalId: true, currency: true, metrics: { select: { date: true }, orderBy: { date: 'asc' }, take: 1 } },
          })

          for (const account of accounts) {
            let upserted = 0
            const firstSync = account.metrics.length === 0

            let from: Date
            const to = new Date()

            if (firstSync) {
              // Backfill: go back as far as possible (37 months for Meta)
              from = new Date()
              from.setMonth(from.getMonth() - 37)
            } else {
              from = new Date()
              from.setDate(from.getDate() - REFETCH_DAYS)
            }

            const chunks = chunkDateRange(from, to)
            for (const chunk of chunks) {
              const metrics = await connector.fetchDailyMetrics(connType, account.externalId, chunk)
              for (const m of metrics) {
                await prisma.metricDaily.upsert({
                  where: { accountId_date: { accountId: account.id, date: new Date(m.date) } },
                  update: {
                    spend: m.spend,
                    impressions: m.impressions,
                    clicks: m.clicks,
                    results: m.results,
                    revenue: m.revenue,
                    reach: m.reach,
                    frequency: m.frequency,
                    syncedAt: new Date(),
                  },
                  create: {
                    accountId: account.id,
                    date: new Date(m.date),
                    spend: m.spend,
                    currency: m.currency || account.currency,
                    impressions: m.impressions,
                    clicks: m.clicks,
                    results: m.results,
                    revenue: m.revenue,
                    reach: m.reach,
                    frequency: m.frequency,
                  },
                })
                upserted++
              }
            }

            details[account.id] = { upserted, firstSync }
          }
        } catch (err) {
          hasError = true
          const e = err as Error
          details[`error_${conn.id}`] = e.message
          logger.error('Sync error for connection', { connectionId: conn.id, platform: connector.platform, error: e.message })

          if (e.message.includes('190') || e.message.includes('expired')) {
            await prisma.connection.update({ where: { id: conn.id }, data: { status: 'EXPIRED' } })
          }
        }
      }
    }

    await prisma.syncRun.update({
      where: { id: syncRunId },
      data: {
        status: hasError ? 'PARTIAL' : 'SUCCESS',
        finishedAt: new Date(),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        detailsJson: details as any,
      },
    })
  } catch (err) {
    await prisma.syncRun.update({
      where: { id: syncRunId },
      data: { status: 'FAILED', finishedAt: new Date(), detailsJson: { error: (err as Error).message } },
    })
  }
}
