import { AdsConnector, Connection, ExternalAdAccount, NormalizedDailyMetric } from './types'
import { NotImplementedError } from '@/lib/errors'

export const googleConnector: AdsConnector = {
  platform: 'GOOGLE',
  async listAdAccounts(_connection: Connection): Promise<ExternalAdAccount[]> {
    throw new NotImplementedError('Google Ads integration coming soon. Developer token pending approval.')
  },
  async fetchDailyMetrics(_connection: Connection, _externalAccountId: string, _range: { from: Date; to: Date }): Promise<NormalizedDailyMetric[]> {
    throw new NotImplementedError('Google Ads integration coming soon.')
  },
}
