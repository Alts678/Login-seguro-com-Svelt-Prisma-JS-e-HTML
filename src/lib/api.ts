const API_BASE = 'http://localhost:3000';

export const api = {
  async register(email: string, password: string) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Registration failed');
    }
    return res.json();
  },

  async login(email: string, password: string) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Login failed');
    }
    return res.json();
  },

  async logout() {
    const res = await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      credentials: 'include'
    });
    if (!res.ok) {
      throw new Error('Logout failed');
    }
    return res.json();
  },

  async getSessions() {
    const res = await fetch(`${API_BASE}/api/sessions`, {
      credentials: 'include'
    });
    if (!res.ok) {
      throw new Error('Failed to fetch sessions');
    }
    return res.json();
  },

  async revokeSession(id: string) {
    const res = await fetch(`${API_BASE}/api/sessions/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    if (!res.ok) {
      throw new Error('Failed to revoke session');
    }
    return res.json();
  },

  async rotateSession() {
    const res = await fetch(`${API_BASE}/api/sessions`, {
      method: 'POST',
      credentials: 'include'
    });
    if (!res.ok) {
      throw new Error('Failed to rotate session');
    }
    return res.json();
  }
};
