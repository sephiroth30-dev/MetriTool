export interface TokenSet {
  accessToken: string
  refreshToken?: string
  expiresAt?: Date
}

export interface Connection {
  id: string
  platform: 'META' | 'TIKTOK' | 'GOOGLE'
  externalUserId: string
  accessToken: string
  refreshToken: string | null
  expiresAt: Date | null
  status: string
}

export interface ExternalAdAccount {
  externalId: string
  name: string
  currency: string
}

export interface NormalizedDailyMetric {
  date: string
  spend: number
  currency: string
  impressions: number
  clicks: number
  results: number
  revenue: number | null
  reach: number | null
  frequency: number | null
}

export interface AdsConnector {
  platform: 'META' | 'TIKTOK' | 'GOOGLE'
  listAdAccounts(connection: Connection): Promise<ExternalAdAccount[]>
  fetchDailyMetrics(
    connection: Connection,
    externalAccountId: string,
    range: { from: Date; to: Date }
  ): Promise<NormalizedDailyMetric[]>
  refreshToken?(connection: Connection): Promise<TokenSet>
}
