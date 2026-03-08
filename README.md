# pSEO Idea Generator

Generate 50+ programmatic SEO page ideas for your product. Enter your product details, get a downloadable Excel spreadsheet with page titles, URL slugs, target keywords, and priority rankings.

## One-Click Deploy

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/template?referralCode=pseo)

OR deploy manually:

### Railway (Recommended)
1. Create a new GitHub repo and push this code
2. Go to [railway.app](https://railway.app) → sign in with GitHub
3. "New Project" → "Deploy from GitHub Repo" → select this repo
4. Add variable: `ANTHROPIC_API_KEY` = your key
5. Done — you get a public URL

### Render (Alternative)
1. Push to GitHub
2. Go to [render.com](https://render.com) → connect GitHub
3. "New Web Service" → select this repo
4. Add variable: `ANTHROPIC_API_KEY`
5. It auto-detects build/start commands from `render.yaml`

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
