# pSEO Idea Generator

Generate 50+ programmatic SEO page ideas for your product. Enter your product details, get a downloadable Excel spreadsheet with page titles, URL slugs, target keywords, and priority rankings.

## Deploy to Railway (Recommended — 2 minutes)

1. Push this folder to a GitHub repo (public or private)
2. Go to [railway.app](https://railway.app), sign in with GitHub
3. Click "New Project" → "Deploy from GitHub Repo" → select this repo
4. Add environment variable: `ANTHROPIC_API_KEY` = your API key
5. Done — Railway gives you a public URL

## Deploy to Render (Alternative — also free tier)

1. Push to GitHub
2. Go to [render.com](https://render.com), connect GitHub
3. Create a "Web Service", select this repo
4. Set environment variable: `ANTHROPIC_API_KEY`
5. Build command: `npm install`
6. Start command: `npm start`

## Run Locally

```bash
cp .env.example .env
# Edit .env and add your Anthropic API key
npm install
npm start
# Open http://localhost:3000
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | Your Anthropic API key |
| `PORT` | No | Server port (default: 3000) |
| `RATE_LIMIT_PER_IP` | No | Max requests per IP per day (default: 3) |
| `MONTHLY_SPEND_CAP_CENTS` | No | Monthly API spend cap in cents (default: 5000 = $50) |

## Security

- Rate limited to 3 uses/IP/day
- Monthly spend cap ($50 default)
- API key stays server-side
- No client-side API exposure
