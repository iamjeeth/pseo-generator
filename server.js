require('dotenv').config();
const express = require('express');
const rateLimit = require('express-rate-limit');
const Anthropic = require('@anthropic-ai/sdk');
const { generateExcel } = require('./generate-excel');
const { appendLead } = require('./leads');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Rate limiting: 3 requests per IP per day
const limiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_PER_IP || '3'),
  message: { error: 'Daily limit reached. Come back tomorrow or contact us for unlimited access.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Monthly spend tracking
let monthlySpendCents = 0;
let currentMonth = new Date().getMonth();
const MONTHLY_CAP = parseInt(process.env.MONTHLY_SPEND_CAP_CENTS || '5000'); // $50 default

function checkSpendCap() {
  const now = new Date();
  if (now.getMonth() !== currentMonth) {
    monthlySpendCents = 0;
    currentMonth = now.getMonth();
  }
  return monthlySpendCents < MONTHLY_CAP;
}

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are a pSEO (programmatic SEO) strategist. Given a product description, generate a comprehensive list of programmatic SEO page ideas.

Return ONLY valid JSON with this exact structure:
{
  "product_summary": "One line summary of the product",
  "categories": [
    {
      "type": "comparison",
      "label": "Comparison Pages",
      "description": "Pages comparing your product to competitors",
      "pages": [
        {
          "title": "Page title / H1",
          "slug": "/suggested-url-slug",
          "target_keyword": "primary keyword to target",
          "search_intent": "transactional|informational|navigational",
          "priority": "high|medium|low",
          "notes": "Brief note on angle or content approach"
        }
      ]
    },
    {
      "type": "alternative",
      "label": "Alternative Pages",
      "description": "Pages targeting users looking for alternatives",
      "pages": [...]
    },
    {
      "type": "use_case",
      "label": "Use Case Pages",
      "description": "Pages targeting specific use cases or audiences",
      "pages": [...]
    },
    {
      "type": "feature",
      "label": "Feature Pages",
      "description": "Pages highlighting specific features for specific needs",
      "pages": [...]
    },
    {
      "type": "integration",
      "label": "Integration / Compatibility Pages",
      "description": "Pages about working with specific tools, platforms, or setups",
      "pages": [...]
    },
    {
      "type": "long_tail",
      "label": "Long-Tail / Question Pages",
      "description": "Pages targeting specific questions or niche queries",
      "pages": [...]
    }
  ]
}

Rules:
- Generate 8-12 pages per category (more for categories with obvious opportunities)
- Make target keywords realistic and searchable (think like a founder who would Google these)
- Prioritize based on likely search volume and conversion intent
- Include competitor names you can infer from the product description
- Slugs should be clean, lowercase, hyphenated
- Be specific — not generic templates. Tailor everything to THIS product.
- If competitors are provided, use their actual names
- For use cases, think about specific industries, roles, and workflows
- For long-tail, think about questions people ask before buying this type of product`;

app.post('/api/generate', limiter, async (req, res) => {
  try {
    const { email, productName, productUrl, description, competitors } = req.body;

    if (!email || !productName || !description) {
      return res.status(400).json({ error: 'Email, product name, and description are required.' });
    }

    if (!checkSpendCap()) {
      return res.status(503).json({ error: 'Service temporarily unavailable. Please try again next month.' });
    }

    // Save lead
    appendLead({ email, productName, productUrl, timestamp: new Date().toISOString() });

    // Build the user prompt
    const userPrompt = `Product: ${productName}
${productUrl ? `Website: ${productUrl}` : ''}
Description: ${description}
${competitors ? `Known competitors: ${competitors}` : ''}

Generate pSEO page ideas for this product.`;

    // Call Claude Haiku
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 4000,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPrompt }],
    });

    // Estimate cost (Haiku: ~$0.25/M input, ~$1.25/M output)
    const inputTokens = response.usage?.input_tokens || 0;
    const outputTokens = response.usage?.output_tokens || 0;
    const costCents = (inputTokens * 0.000025) + (outputTokens * 0.000125);
    monthlySpendCents += Math.ceil(costCents * 100);

    // Parse the JSON response
    const text = response.content[0].text;
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return res.status(500).json({ error: 'Failed to generate ideas. Please try again.' });
    }

    const ideas = JSON.parse(jsonMatch[0]);

    // Generate Excel file
    const buffer = await generateExcel(ideas, productName);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${productName.replace(/[^a-zA-Z0-9]/g, '-')}-pseo-ideas.xlsx"`);
    res.send(buffer);

  } catch (err) {
    console.error('Generation error:', err.message);
    if (err.status === 429) {
      return res.status(429).json({ error: 'API rate limited. Please try again in a minute.' });
    }
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`pSEO Generator running on http://localhost:${PORT}`));
