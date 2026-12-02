const axios = require('axios');
const logger = require('../config/logger');

async function chat(req, res, next) {
  try {
    const { message, history = [] } = req.body;

    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }
    if (message.length > 2000) {
      return res.status(400).json({ error: 'Message too long (max 2000 characters)' });
    }
    // Keep only the last 20 turns, each trimmed, so one request can't run up the AI bill.
    const recentHistory = (Array.isArray(history) ? history : [])
      .slice(-20)
      .filter((m) => m && typeof m.content === 'string')
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({ error: 'Chatbot service not configured' });
    }

    const systemPrompt = `You are WC Fantasy Assistant, an AI chatbot for a Fantasy Football application dedicated to the FIFA World Cup 2026. You help users with:
- Team composition advice and player recommendations
- Understanding the scoring system and rules
- League strategy and transfer tips
- World Cup 2026 match information and predictions
- General fantasy football questions

Be friendly, concise, and football-knowledgeable. Respond in the same language the user writes in.`;

    const contents = [];
    for (const msg of recentHistory) {
      contents.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }],
      });
    }
    contents.push({ role: 'user', parts: [{ text: message }] });

    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const response = await axios.post(url, {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
    }, { timeout: 30000, headers: { 'x-goog-api-key': apiKey } });

    const reply = response.data.candidates?.[0]?.content?.parts?.[0]?.text
      || 'Sorry, I could not generate a response.';

    res.json({ reply });
  } catch (err) {
    if (err.response?.status === 429) {
      return res.status(429).json({ error: 'Chatbot rate limit reached. Please try again later.' });
    }
    logger.error('Chatbot error', { error: err.message });
    next(err);
  }
}

module.exports = { chat };
