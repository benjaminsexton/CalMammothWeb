# CalMammoth Web App — Secure Deployment

## ⚠️ IMPORTANT: Your API Key is Now Protected

This app uses a **serverless backend proxy** to keep your OpenAI API key secret. It's never exposed to the browser.

---

## Local Development

1. **Copy the environment template:**
   ```bash
   cp .env.example .env.local
   ```

2. **Add your API key to `.env.local`:**
   ```
   OPENAI_API_KEY=sk-proj-your-actual-key-here
   ```

3. **Install and run:**
   ```bash
   npm install
   npm run dev
   ```

---

## Deploy to Vercel (Secure, Free)

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/calmammoth.git
git push -u origin main
```

**Important:** The `.gitignore` file prevents your `.env.local` from being committed. Your API key stays safe.

### Step 2: Deploy on Vercel
1. Go to https://vercel.com → "New Project"
2. Import your GitHub repo
3. **Before clicking Deploy**, go to "Environment Variables"
4. Add:
   ```
   OPENAI_API_KEY = sk-proj-your-key-here
   ```
5. Click "Deploy"

### Step 3: Done!
Your app is live. The API key lives only on Vercel's servers — it's never visible in the browser.

---

## Changing the AI Model

In `api/chat.js`, line 19, you can swap models:
- `gpt-4o` — Best quality (default)
- `gpt-4o-mini` — Cheaper, faster, still great
- `gpt-4-turbo` — Previous generation

---

## How It Works (Security)

**Before (Insecure):**
```
User's Browser → OpenAI API (with exposed key)
```

**Now (Secure):**
```
User's Browser → Your Vercel Backend → OpenAI API (key hidden)
```

The file `api/chat.js` is a serverless function that runs on Vercel's servers (not in the browser). Your API key is stored as an environment variable on Vercel and never sent to users.

---

## Updating Your Deployment

Just push to GitHub:
```bash
git add .
git commit -m "Updated feature"
git push
```
Vercel auto-deploys in ~30 seconds.

---

## Custom Domain (Optional)
Vercel Settings → Domains → add `calmammoth.com` (if you own it)

---

## Sharing with Friends

Send them your Vercel URL (e.g., `calmammoth.vercel.app`). They can:
- Bookmark it
- Add to iPhone home screen (looks like a native app)
- Use on any device

Everyone's data stays private in their browser's localStorage.
