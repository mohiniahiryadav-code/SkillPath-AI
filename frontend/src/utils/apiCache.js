import axios from 'axios';

const CACHE_TTL_MS = 45 * 1000; // 45s client-side cache for fast back-and-forth navigation
const responseCache = new Map();
const inFlightRequests = new Map();

const BYPASS_PATTERNS = ['/auth/', '/assessments/', '/interview/', '/proctoring/'];

function shouldCacheUrl(url = '') {
  return !BYPASS_PATTERNS.some((pattern) => url.includes(pattern));
}

function getCacheKey(url, config) {
  const token = (typeof localStorage !== 'undefined' && localStorage.getItem('token')) || 'anon';
  const params = config?.params ? JSON.stringify(config.params) : '';
  return `${token.slice(-12)}::${url}::${params}`;
}

export function clearApiCache() {
  responseCache.clear();
}

export function installAxiosCache() {
  if (axios.__skillpathCacheInstalled) return;
  axios.__skillpathCacheInstalled = true;

  const originalGet = axios.get.bind(axios);

  axios.get = async function cachedGet(url, config) {
    if (!shouldCacheUrl(url) || config?.skipCache) {
      return originalGet(url, config);
    }

    const key = getCacheKey(url, config);
    const cached = responseCache.get(key);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return cached.response;
    }

    if (inFlightRequests.has(key)) {
      return inFlightRequests.get(key);
    }

    const promise = originalGet(url, config)
      .then((res) => {
        responseCache.set(key, { ts: Date.now(), response: res });
        inFlightRequests.delete(key);
        return res;
      })
      .catch((err) => {
        inFlightRequests.delete(key);
        throw err;
      });

    inFlightRequests.set(key, promise);
    return promise;
  };

  // Automatically invalidate cached GET data whenever any mutation completes
  axios.interceptors.response.use(
    (response) => {
      const method = response.config?.method?.toLowerCase();
      if (method && method !== 'get') {
        clearApiCache();
      }
      return response;
    },
    (error) => Promise.reject(error)
  );
}
