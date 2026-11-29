import { useContext, useEffect, useState } from "react";
import { CategoryContext, SearchContext } from "../conext";

const API_BASE = "https://gnews.io/api/v4";
const API_KEY = import.meta.env.VITE_NEWS_API_KEY;

// GNews free plan allows ~1 request per second. Waiting a moment before
// fetching means a request that is immediately superseded (React StrictMode's
// double effect run in dev, fast category clicks) is never sent at all.
const FETCH_DELAY_MS = 300;

const buildUrl = (category, searchTerm) => {
  if (searchTerm && searchTerm.trim() !== "") {
    return `${API_BASE}/search?q=${encodeURIComponent(
      searchTerm.trim()
    )}&apikey=${API_KEY}`;
  }
  const categoryParam = category ? `category=${category}&` : "";
  return `${API_BASE}/top-headlines?${categoryParam}country=gb&apikey=${API_KEY}`;
};

const useNewsQuery = () => {
  const [newsData, setNewsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noData, setNoData] = useState(false);
  const [error, setError] = useState(null);
  const { selectedCategory } = useContext(CategoryContext);
  const { searchTerm } = useContext(SearchContext);

  useEffect(() => {
    const controller = new AbortController();

    // Clear the previous result so an old error or "no data" doesn't stick.
    setLoading(true);
    setError(null);
    setNoData(false);

    const fetchNewsData = async () => {
      try {
        const response = await fetch(buildUrl(selectedCategory, searchTerm), {
          signal: controller.signal,
        });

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

        setNewsData(sorted);
        setNoData(sorted.length === 0);
        setLoading(false);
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
  }, [selectedCategory, searchTerm]);

  return { newsData, loading, error, noData };
};

export default useNewsQuery;
