import axios from 'axios';
import type { AuthResponse } from '../../../types';

let baseURL =
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000/api'
    : 'https://ai-code-reviewer-b244.onrender.com/api');

// Ensure baseURL ends with /api
if (baseURL && !baseURL.endsWith('/api') && !baseURL.endsWith('/api/')) {
  baseURL = baseURL.replace(/\/+$/, '') + '/api';
}

export const api = axios.create({
  baseURL,
  withCredentials: true,
});

export const register = async (
  name: string,
  email: string,
  password: string
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/register', {
    name,
    email,
    password,
  });
  return response.data;
};

export const login = async (
  email: string,
  password: string
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/login', {
    email,
    password,
  });
  return response.data;
};

export const logout = async (): Promise<{ success: boolean; message?: string }> => {
  const response = await api.get<{ success: boolean; message?: string }>('/auth/logout');
  return response.data;
};

export const getCurrentUser = async (): Promise<AuthResponse> => {
  const response = await api.get<AuthResponse>('/auth/user', { timeout: 30000 });
  return response.data;
};
