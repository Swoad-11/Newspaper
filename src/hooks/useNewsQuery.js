import { useCallback, useContext, useEffect, useState } from "react";
import { CategoryContext, SearchContext } from "../conext";

const API_BASE = "https://gnews.io/api/v4";
const API_KEY = import.meta.env.VITE_NEWS_API_KEY;

// GNews free plan allows ~1 request per second. Waiting a moment before
// fetching means a request that is immediately superseded (React StrictMode's
// double effect run in dev, fast category clicks) is never sent at all.
const FETCH_DELAY_MS = 300;

// The free plan also allows only 100 requests a day, so reuse recent results.
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_PREFIX = "news-cache:";

// Path + query without the API key; used as both the request and cache key.
const buildPath = (category, searchTerm) => {
  if (searchTerm && searchTerm.trim() !== "") {
    return `/search?q=${encodeURIComponent(searchTerm.trim())}`;
  }
  const categoryParam = category ? `category=${category}&` : "";
  return `/top-headlines?${categoryParam}country=gb`;
};

const readCache = (path) => {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + path);
    if (!raw) return null;
    const { savedAt, articles } = JSON.parse(raw);
    if (Date.now() - savedAt > CACHE_TTL_MS || !Array.isArray(articles)) {
      sessionStorage.removeItem(CACHE_PREFIX + path);
      return null;
    }
    return articles;
  } catch {
    return null; // storage blocked or corrupt entry: just fetch
  }
};

const writeCache = (path, articles) => {
  try {
    sessionStorage.setItem(
      CACHE_PREFIX + path,
      JSON.stringify({ savedAt: Date.now(), articles })
    );
  } catch {
    // storage full or blocked: caching is optional
  }
};

const useNewsQuery = () => {
  const [newsData, setNewsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noData, setNoData] = useState(false);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const { selectedCategory } = useContext(CategoryContext);
  const { searchTerm } = useContext(SearchContext);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    const path = buildPath(selectedCategory, searchTerm);

    // Clear the previous result so an old error or "no data" doesn't stick.
    setError(null);

    const showArticles = (articles) => {
      setNewsData(articles);
      setNoData(articles.length === 0);
      setLoading(false);
    };

    const cached = readCache(path);
    if (cached) {
      showArticles(cached);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setNoData(false);

    const fetchNewsData = async () => {
      try {
        const separator = path.includes("?") ? "&" : "?";
        const response = await fetch(
          `${API_BASE}${path}${separator}apikey=${API_KEY}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          const message =
            response.status === 429
              ? "Too many requests to the news API. Please wait a moment and try again."
              : `Failed to fetch News data: ${response.status}`;
          throw new Error(message);
        }

        const data = await response.json();
        const articles = data?.articles ?? data?.result;
        if (!Array.isArray(articles)) {
          throw new Error("Invalid API response format");
        }

        // Articles with an image first (GNews uses `image`, not `urlToImage`).
        const sorted = [...articles].sort(
          (a, b) => Number(!a.image) - Number(!b.image)
        );

        writeCache(path, sorted);
        showArticles(sorted);
      } catch (err) {
        if (err.name === "AbortError") return; // superseded by a newer request
        setError(err);
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchNewsData, FETCH_DELAY_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [selectedCategory, searchTerm, attempt]);

  return { newsData, loading, error, noData, retry };
};

export default useNewsQuery;
