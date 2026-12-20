import axios from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.themoviedb.org/';
// TMDB's v3 key is a public client credential; restrict its usage in TMDB settings.
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || 'dfa4c2c7c1de1005adee824dc5593672';

export const tmdbClient = axios.create({
  baseURL: BASE_URL,
  timeout: 12_000,
  params: {
    api_key: API_KEY,
  },
  headers: {
    'Content-Type': 'application/json',
  },
});

export default tmdbClient;
