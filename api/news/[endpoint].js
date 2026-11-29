// Vercel serverless function: GET /api/news/top-headlines or /api/news/search
//
// GNews's free plan only allows browser (CORS) requests from localhost, so the
// deployed site can't call it directly. This function calls GNews from the
// server instead, which also keeps the API key out of the browser.
//
// Needs the GNEWS_API_KEY environment variable set in the Vercel project.

const ENDPOINTS = new Set(["top-headlines", "search"]);
const ALLOWED_PARAMS = ["q", "category", "country", "lang", "max"];

export default async function handler(req, res) {
  const { endpoint } = req.query;
  if (!ENDPOINTS.has(endpoint)) {
    return res.status(404).json({ errors: ["Unknown endpoint"] });
  }

  const apiKey = process.env.GNEWS_API_KEY;
  if (!apiKey) {
    return res
      .status(500)
      .json({ errors: ["GNEWS_API_KEY is not set on the server"] });
  }

  const params = new URLSearchParams();
  for (const name of ALLOWED_PARAMS) {
    const value = req.query[name];
    if (typeof value === "string" && value !== "") params.set(name, value);
  }
  params.set("apikey", apiKey);

  try {
    const upstream = await fetch(
      `https://gnews.io/api/v4/${endpoint}?${params}`
    );
    const body = await upstream.text();

    if (upstream.ok) {
      // Let Vercel's CDN reuse a response for 10 minutes, so many visitors
      // share one GNews request (the free plan allows 100 a day).
      res.setHeader(
        "Cache-Control",
        "public, s-maxage=600, stale-while-revalidate=300"
      );
    }
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.status(upstream.status).send(body);
  } catch {
    return res.status(502).json({ errors: ["Could not reach GNews"] });
  }
}
