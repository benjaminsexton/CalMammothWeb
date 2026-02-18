// This runs on Vercel's servers (not in the browser)
// Your API key stays secret here

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages, system } = req.body;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`, // Secret environment variable
      },
      body: JSON.stringify({
        model: 'gpt-4o', // or 'gpt-4o-mini' for cheaper, or 'gpt-4-turbo'
        max_tokens: 300,
        messages: [
          { role: 'system', content: system },
          ...messages
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    // Convert OpenAI response format to match what the frontend expects
    const formatted = {
      content: [{
        type: 'text',
        text: data.choices[0]?.message?.content || ''
      }]
    };

    res.status(200).json(formatted);
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
