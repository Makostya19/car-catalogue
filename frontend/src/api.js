const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');
const TOKEN_KEY = 'harbor_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));
export const imageUrl = (u) => (!u ? null : /^https?:/.test(u) ? u : API_URL + u);

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
  get fieldErrors() {
    return Object.fromEntries(this.errors.filter((e) => e.field).map((e) => [e.field, e.message]));
  }
}

export async function request(path, { method = 'GET', body, form, query } = {}) {
  const url = new URL(`${API_URL}/api${path}`);
  for (const [k, v] of Object.entries(query || {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  }
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(url, { method, headers, body: form ?? (body ? JSON.stringify(body) : undefined) });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(res.status, data.message || 'Something went wrong. Please try again.', data.errors);
  }
  return data.data ?? data;
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),
  cars: (query) => request('/cars', { query }),
  car: (id) => request(`/cars/${id}`),
  filterOptions: () => request('/cars/meta/filters'),
  favorites: (query) => request('/favorites', { query }),
  favoriteIds: () => request('/favorites/ids'),
  addFavorite: (id) => request(`/favorites/${id}`, { method: 'POST' }),
  removeFavorite: (id) => request(`/favorites/${id}`, { method: 'DELETE' }),
  myDashboard: () => request('/dashboard/me'),
  adminDashboard: () => request('/admin/dashboard'),
  adminCars: (query) => request('/admin/cars', { query }),
  adminCar: (id) => request(`/admin/cars/${id}`),
  adminCarHistory: (id) => request(`/admin/cars/${id}/history`),
  createCar: (form) => request('/admin/cars', { method: 'POST', form }),
  updateCar: (id, form) => request(`/admin/cars/${id}`, { method: 'PUT', form }),
  changeStatus: (id, body) => request(`/admin/cars/${id}/status`, { method: 'PATCH', body }),
  archiveCar: (id) => request(`/admin/cars/${id}`, { method: 'DELETE' }),
  adminUsers: (query) => request('/admin/users', { query }),
  setUserRole: (id, role) => request(`/admin/users/${id}/role`, { method: 'PATCH', body: { role } }),
  setUserActive: (id, isActive) => request(`/admin/users/${id}/status`, { method: 'PATCH', body: { isActive } }),
};
