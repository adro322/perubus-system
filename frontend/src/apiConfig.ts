const configuredApiUrl = import.meta.env.VITE_API_URL?.trim() || 'http://localhost:8080';

export const API_BASE_URL = configuredApiUrl.replace(/\/+$/, '');
