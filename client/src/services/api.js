const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const TOKEN_STORAGE_KEY = 'BGT_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Request failed. Please try again.');
  }

  return data;
}

export function registerUser(payload) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getCurrentUser() {
  return apiRequest('/auth/me');
}

export function getReadings(date = '') {
  const query = date ? `?date=${encodeURIComponent(date)}` : '';
  return apiRequest(`/readings${query}`);
}

export function createReading(payload) {
  return apiRequest('/readings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateReading(id, payload) {
  return apiRequest(`/readings/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteReading(id) {
  return apiRequest(`/readings/${id}`, {
    method: 'DELETE',
  });
}

export function getReports(date = '') {
  const query = date ? `?date=${encodeURIComponent(date)}` : '';
  return apiRequest(`/reports${query}`);
}
