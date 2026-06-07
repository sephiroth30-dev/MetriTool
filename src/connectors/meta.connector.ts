import { AdsConnector, Connection, ExternalAdAccount, NormalizedDailyMetric, TokenSet } from './types'
import { logger } from '@/lib/logger'
import { decrypt } from '@/lib/crypto'

// Action types to treat as "results" per objective, in priority order
const RESULT_ACTION_TYPES = [
  'lead',
  'onsite_conversion.lead_grouped',
  'offsite_conversion.fb_pixel_lead',
  'purchase',
]

async function metaGet(path: string, token: string, params: Record<string, string> = {}) {
  const url = new URL(`https://graph.facebook.com/v19.0${path}`)
  url.searchParams.set('access_token', token)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)

  let delay = 1000
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url.toString())
    const data = await res.json()

    if (res.status === 429 || data?.error?.code === 17) {
      logger.warn('Meta rate limit hit, backing off', { attempt, delay })
      await new Promise(r => setTimeout(r, delay))
      delay *= 2
      continue
    }
    if (!res.ok) throw new Error(data?.error?.message ?? `Meta API error ${res.status}`)
    return data
  }
  throw new Error('Meta API rate limit exceeded after retries')
}

function extractResults(actions: Array<{ action_type: string; value: string }> | undefined): number {
  if (!actions) return 0
  for (const actionType of RESULT_ACTION_TYPES) {
    const found = actions.find(a => a.action_type === actionType)
    if (found) return Number(found.value)
  }
  return 0
}

function extractRevenue(actionValues: Array<{ action_type: string; value: string }> | undefined): number | null {
  if (!actionValues) return null
  const purchase = actionValues.find(a => a.action_type === 'purchase')
  return purchase ? Number(purchase.value) : null
}

export const metaConnector: AdsConnector = {
  platform: 'META',

  async listAdAccounts(connection: Connection): Promise<ExternalAdAccount[]> {
    const token = decrypt(connection.accessToken)
    const data = await metaGet('/me/adaccounts', token, {
      fields: 'id,name,currency,account_status',
    })
    return (data.data ?? []).map((acc: { id: string; name: string; currency: string }) => ({
      externalId: acc.id,
      name: acc.name,
      currency: acc.currency,
    }))
  },

  async fetchDailyMetrics(
    connection: Connection,
    externalAccountId: string,
    range: { from: Date; to: Date }
  ): Promise<NormalizedDailyMetric[]> {
    const token = decrypt(connection.accessToken)
    const since = range.from.toISOString().slice(0, 10)
    const until = range.to.toISOString().slice(0, 10)

    const results: NormalizedDailyMetric[] = []
    let after: string | undefined

    do {
      const params: Record<string, string> = {
        time_increment: '1',
        time_range: JSON.stringify({ since, until }),
        fields: 'spend,impressions,clicks,actions,action_values,reach,frequency',
        limit: '100',
      }
      if (after) params.after = after

      const data = await metaGet(`/${externalAccountId}/insights`, token, params)

      for (const row of data.data ?? []) {
        results.push({
          date: row.date_start,
          spend: Number(row.spend ?? 0),
          currency: '', // currency comes from account
          impressions: Number(row.impressions ?? 0),
          clicks: Number(row.clicks ?? 0),
          results: extractResults(row.actions),
          revenue: extractRevenue(row.action_values),
          reach: row.reach ? Number(row.reach) : null,
          frequency: row.frequency ? Number(row.frequency) : null,
        })
      }

      after = data.paging?.cursors?.after
      if (!data.paging?.next) break
    } while (after)

    return results
  },

  async refreshToken(connection: Connection): Promise<TokenSet> {
    const token = decrypt(connection.accessToken)
    const res = await fetch(
      `https://graph.facebook.com/v19.0/oauth/access_token?` +
      `grant_type=fb_exchange_token&client_id=${process.env.META_APP_ID}&` +
      `client_secret=${process.env.META_APP_SECRET}&fb_exchange_token=${token}`
    )
    const data = await res.json()
    if (!res.ok) throw new Error(data.error?.message ?? 'Token refresh failed')
    const expiresAt = new Date(Date.now() + (data.expires_in ?? 5184000) * 1000)
    return { accessToken: data.access_token, expiresAt }
  },
}
