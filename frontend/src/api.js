const API = `${import.meta.env.VITE_API_URL || ''}/api`;

const getHeaders = (token, isForm = false) => {
  const headers = {};
  if (!isForm) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
};

async function request(path, options = {}) {
  const res = await fetch(`${API}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export const authApi = {
  register: (body) =>
    request('/auth/register', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(body),
    }),
  login: (body) =>
    request('/auth/login', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(body),
    }),
  me: (token) => request('/auth/me', { headers: getHeaders(token) }),
};

export const userApi = {
  list: (token) => request('/users/list', { headers: getHeaders(token) }),
  search: (token, q) => request(`/users/search?q=${encodeURIComponent(q)}`, { headers: getHeaders(token) }),
  get: (token, id) => request(`/users/${id}`, { headers: getHeaders(token) }),
  updateProfile: (token, formData) =>
    request('/users/profile', { method: 'PUT', headers: getHeaders(token, true), body: formData }),
  updatePrivacy: (token, body) =>
    request('/users/privacy', {
      method: 'PUT',
      headers: getHeaders(token),
      body: JSON.stringify(body),
    }),
  block: (token, id) => request(`/users/block/${id}`, { method: 'POST', headers: getHeaders(token) }),
  unblock: (token, id) => request(`/users/block/${id}`, { method: 'DELETE', headers: getHeaders(token) }),
};

export const chatApi = {
  list: (token) => request('/chats', { headers: getHeaders(token) }),
  direct: (token, userId) =>
    request('/chats/direct', {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ userId }),
    }),
  group: (token, name, participantIds) =>
    request('/chats/group', {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ name, participantIds }),
    }),
  pin: (token, id) => request(`/chats/${id}/pin`, { method: 'PUT', headers: getHeaders(token) }),
  mute: (token, id, hours) =>
    request(`/chats/${id}/mute`, {
      method: 'PUT',
      headers: getHeaders(token),
      body: JSON.stringify({ hours }),
    }),
  archive: (token, id) => request(`/chats/${id}/archive`, { method: 'PUT', headers: getHeaders(token) }),
  delete: (token, id) => request(`/chats/${id}`, { method: 'DELETE', headers: getHeaders(token) }),
};

export const messageApi = {
  list: (token, chatId) => request(`/messages/${chatId}`, { headers: getHeaders(token) }),
  send: (token, chatId, formData) =>
    request(`/messages/${chatId}`, {
      method: 'POST',
      headers: getHeaders(token, true),
      body: formData,
    }),
  read: (token, id) => request(`/messages/${id}/read`, { method: 'PUT', headers: getHeaders(token) }),
  star: (token, id) => request(`/messages/${id}/star`, { method: 'PUT', headers: getHeaders(token) }),
  delete: (token, id, forEveryone) =>
    request(`/messages/${id}?forEveryone=${forEveryone}`, {
      method: 'DELETE',
      headers: getHeaders(token),
    }),
  starred: (token) => request('/messages/starred/all', { headers: getHeaders(token) }),
};

export const friendApi = {
  list: (token) => request('/friends', { headers: getHeaders(token) }),
  requests: (token) => request('/friends/requests', { headers: getHeaders(token) }),
  status: (token, userId) => request(`/friends/status/${userId}`, { headers: getHeaders(token) }),
  sendRequest: (token, userId) =>
    request(`/friends/request/${userId}`, { method: 'POST', headers: getHeaders(token) }),
  accept: (token, requestId) =>
    request(`/friends/accept/${requestId}`, { method: 'PUT', headers: getHeaders(token) }),
  reject: (token, requestId) =>
    request(`/friends/reject/${requestId}`, { method: 'PUT', headers: getHeaders(token) }),
  cancel: (token, requestId) =>
    request(`/friends/request/${requestId}`, { method: 'DELETE', headers: getHeaders(token) }),
};


export const notificationApi = {
  list: (token) => request('/notifications', { headers: getHeaders(token) }),
  unreadCount: (token) => request('/notifications/unread-count', { headers: getHeaders(token) }),
  markAllRead: (token) => request('/notifications/read-all', { method: 'PUT', headers: getHeaders(token) }),
  markRead: (token, id) =>
    request(`/notifications/${id}/read`, { method: 'PUT', headers: getHeaders(token) }),
};

export const mediaUrl = (path) => (path?.startsWith('http') ? path : path || '');
