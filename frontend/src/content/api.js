import { apiClient } from '../api/client'

export const contentApi = {
  public: (signal) => apiClient.get('/api/site-content/public', { authenticated: false, signal }),
  read: () => apiClient.get('/api/site-content/'),
  publish: (section, revision, data) => apiClient.put('/api/site-content/sections/' + section, { revision, data }),
}