import { apiClient } from '../api/client'

export const categoriesApi = {
  list: (publicOnly = false, signal) => apiClient.get(publicOnly ? '/api/categories/public' : '/api/categories/', { authenticated: !publicOnly, signal }),
  create: (data) => apiClient.post('/api/categories/', data),
  update: (id, data) => apiClient.put('/api/categories/' + id, data),
}