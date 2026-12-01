import axios from 'axios';
import * as SecureStore from './secureStore';

// url padrao gravada no build; pode ser trocada no app (tela de login > servidor)
export const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://pentagon-whacking-tubular.ngrok-free.dev';
const API_URL_KEY = 'mantis_api_url';

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

const api = axios.create({
  baseURL: DEFAULT_API_URL,
  headers: {
    'ngrok-skip-browser-warning': 'true',
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  },
});

// aceita "10.0.0.5:3000" ou "https://x.com/" e devolve "http://10.0.0.5:3000" / "https://x.com"
export function normalizeApiUrl(url: string): string {
  let clean = url.trim().replace(/\/+$/, '');
  if (clean && !/^https?:\/\//i.test(clean)) clean = `http://${clean}`;
  return clean;
}

let apiUrlLoaded: Promise<void> | null = null;

export function loadApiUrl(): Promise<void> {
  if (!apiUrlLoaded) {
    apiUrlLoaded = SecureStore.getItemAsync(API_URL_KEY)
      .then((saved) => {
        if (saved) api.defaults.baseURL = saved;
      })
      .catch(() => {});
  }
  return apiUrlLoaded;
}

export function getApiUrl(): string {
  return api.defaults.baseURL || DEFAULT_API_URL;
}

export async function setApiUrl(url: string): Promise<string> {
  const clean = normalizeApiUrl(url) || DEFAULT_API_URL;
  if (clean === DEFAULT_API_URL) {
    await SecureStore.deleteItemAsync(API_URL_KEY);
  } else {
    await SecureStore.setItemAsync(API_URL_KEY, clean);
  }
  api.defaults.baseURL = clean;
  return clean;
}

loadApiUrl();

api.interceptors.request.use(
  async (config) => {
    await loadApiUrl();
    config.baseURL = getApiUrl();

    const url = config.url || '';
    const isAuthRoute = url === '/auth/login' || url === '/auth';
    if (!isAuthRoute) {
      const token = await SecureStore.getItemAsync('mantis_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    config.headers['ngrok-skip-browser-warning'] = 'true';
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/logout');

    if (status === 401 && !isAuthRoute && onUnauthorized) {
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

export default api;
