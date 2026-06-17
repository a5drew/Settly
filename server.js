const express = require('express');
const path = require('path');

const app = express();
app.use(express.json());

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'settly-app.html'));
});

app.post('/api/subscribe', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';

  if (!email || !email.includes('@') || !email.includes('.')) {
    return res.status(400).json({ error: 'Valid email required.' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const audienceId = process.env.RESEND_AUDIENCE_ID;

  if (!apiKey || !audienceId) {
    console.error('Missing RESEND_API_KEY or RESEND_AUDIENCE_ID');
    return res.status(500).json({ error: 'Server configuration error.' });
  }

  let r;
  try {
    r = await fetch(`https://api.resend.com/audiences/${audienceId}/contacts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, unsubscribed: false }),
    });
  } catch (err) {
    console.error('Resend fetch failed', err);
    return res.status(500).json({ error: 'Could not reach waitlist service.' });
  }

  if (r.ok || r.status === 409) {
    return res.status(200).json({ ok: true });
  }

  const payload = await r.json().catch(() => ({}));
  console.error('Resend error', r.status, payload);
  return res.status(500).json({ error: 'Could not add to waitlist.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Settly running on port ${PORT}`));
