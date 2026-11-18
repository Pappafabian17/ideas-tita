import { apiClient } from '../api/client'
const base = '/api/recipes'
export const recipesApi = {
  list: (signal) => apiClient.get(base + '/', { signal }),
  read: (id) => apiClient.get(base + '/' + id),
  create: (data) => apiClient.post(base + '/', data),
  update: (id, data) => apiClient.put(base + '/' + id, data),
  image: (id, signal) => apiClient.get(base + '/' + id + '/image', { binary: true, signal }),
  upload: (id, revision, file) => {
    const data = new FormData(); data.append('revision', revision); data.append('file', file)
    return apiClient.post(base + '/' + id + '/image', data, { isFormData: true })
  },
  publish: (id, revision) => apiClient.post(base + '/' + id + '/publish', { revision }),
  unpublish: (id, revision) => apiClient.post(base + '/' + id + '/unpublish', { revision }),
  publicList: (tag, signal) => apiClient.get(base + '/public' + (tag ? '?tag=' + encodeURIComponent(tag) : ''), { authenticated: false, signal }),
  publicRead: (id, signal) => apiClient.get(base + '/public/' + id, { authenticated: false, signal }),
  tags: (signal) => apiClient.get(base + '/public/tags', { authenticated: false, signal }),
}
