import { AdsConnector, Connection, ExternalAdAccount, NormalizedDailyMetric } from './types'
import { decrypt } from '@/lib/crypto'

async function tiktokGet(path: string, token: string, params: Record<string, string> = {}) {
  const url = new URL(`https://business-api.tiktok.com/open_api/v1.3${path}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)

  const res = await fetch(url.toString(), {
    headers: { 'Access-Token': token, 'Content-Type': 'application/json' },
  })
  const data = await res.json()
  if (data.code !== 0) throw new Error(data.message ?? `TikTok API error`)
  return data.data
}

export const tiktokConnector: AdsConnector = {
  platform: 'TIKTOK',

  async listAdAccounts(connection: Connection): Promise<ExternalAdAccount[]> {
    const token = decrypt(connection.accessToken)
    const data = await tiktokGet('/oauth2/advertiser/get/', token)
    return (data.list ?? []).map((acc: { advertiser_id: string; advertiser_name: string; currency: string }) => ({
      externalId: acc.advertiser_id,
      name: acc.advertiser_name,
      currency: acc.currency,
    }))
  },

  async fetchDailyMetrics(
    connection: Connection,
    externalAccountId: string,
    range: { from: Date; to: Date }
  ): Promise<NormalizedDailyMetric[]> {
    const token = decrypt(connection.accessToken)
    const results: NormalizedDailyMetric[] = []
    let page = 1
    let totalPages = 1

    do {
      const params = {
        advertiser_id: externalAccountId,
        data_level: 'AUCTION_ADVERTISER',
        dimensions: JSON.stringify(['stat_time_day']),
        metrics: JSON.stringify(['spend', 'impressions', 'clicks', 'conversions', 'reach', 'frequency']),
        start_date: range.from.toISOString().slice(0, 10),
        end_date: range.to.toISOString().slice(0, 10),
        page: String(page),
        page_size: '100',
      }

      const data = await tiktokGet('/report/integrated/get/', token, params)
      totalPages = data.page_info?.total_page ?? 1

      for (const row of data.list ?? []) {
        const m = row.metrics
        results.push({
          date: row.dimensions.stat_time_day.slice(0, 10),
          spend: Number(m.spend ?? 0),
          currency: '',
          impressions: Number(m.impressions ?? 0),
          clicks: Number(m.clicks ?? 0),
          results: Number(m.conversions ?? 0),
          revenue: null,
          reach: m.reach ? Number(m.reach) : null,
          frequency: m.frequency ? Number(m.frequency) : null,
        })
      }
      page++
    } while (page <= totalPages)

    return results
  },
}
