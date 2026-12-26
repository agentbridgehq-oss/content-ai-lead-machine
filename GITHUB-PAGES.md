# GitHub Pages Deployment — Content AI Lead Machine (Complete)

Everything is built and wired. You just need to push it to GitHub and enable Pages. **No backend, no paid hosting, no Stripe keys in code.**

## What you get
- **Free grader** (Answer-to-Call Grader): contractor enters their site → 0–100 score → fix list → email capture
- **Pilot offer page** (Answer-Ready Local Pages): Stripe Payment Link button — you set the price in Stripe, no backend needed
- **Lead capture**: Formspree free tier (50/month) or `mailto:` fallback
- **Thank-you + cancel pages** after Stripe checkout
- **Privacy page, 404 page, social share tags** (Open Graph) — ready to post the link

## File structure
```
content-ai-lead-machine/
  index.html          grader + lead capture
  pilot.html          pilot offer + Stripe Payment Link
  pilot-success.html  thank you after payment
  pilot-cancel.html   cancelled checkout
  privacy.html        privacy notice
  404.html            page not found
  app.js              client-side grader + lead capture + Stripe redirect
  styles.css          design system
  fonts/              self-hosted OFL fonts (Fraunces + Manrope)
  .gitignore
  CNAME.example       rename to CNAME if using a custom domain
  GITHUB-PAGES.md     this file
```

---

## Step-by-step: Go live in 10 minutes

### 1. Create the GitHub repo
Go to github.com → New repository → name it `content-ai-lead-machine` → public → Create.

### 2. Push the files
From this folder on your computer:
```bash
cd "C:\Users\hunte\Downloads\My avatar welcome video_files\content-ai-lead-machine"
git init
git add .
git commit -m "Initial lead machine"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/content-ai-lead-machine.git
git push -u origin main
```

### 3. Enable GitHub Pages (free)
In your repo: **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main` / folder: `/ (root)` → **Save**

Your site is live at: `https://YOUR-USERNAME.github.io/content-ai-lead-machine/`

### 4. Set up Stripe payments (you activate when customers come)
1. Log into **Stripe Dashboard** → **Product catalog** → **Add product**
2. Product: "Answer-Ready Local Pages pilot" → set **your price** (one-time, you decide)
3. **Create a Payment Link** → copy the URL (e.g. `https://buy.stripe.com/...`)
4. Open `public/pilot.html`, find `data-stripe-payment-link=""`, paste your link inside the quotes
5. Commit and push

> **Important:** The button shows "Price not yet configured" until you add the link. No keys are stored in code. Nothing is spent until a customer clicks and pays.

### 5. Set up lead capture (Formspree — free)
1. Go to **formspree.io** → create a free form → copy your endpoint URL (e.g. `https://formspree.io/f/xxxxxx`)
2. Open `public/index.html`, find `data-form-endpoint=""`, paste your endpoint inside the quotes
3. Commit and push
4. *(No Formspree? The form falls back to `mailto:` — opens the visitor's email client. Works with zero services.)*

### 6. (Optional) Custom domain
Rename `CNAME.example` → `CNAME`, put your domain inside (e.g. `www.yourcontractorsite.com`), commit and push. Then add the domain in GitHub Pages settings.

---

## Test the live flow
1. Open your Pages URL
2. Fill out the grader → get your 0–100 score → see fix list
3. Enter email → "Send my report" → thank-you message
4. Click "Start the pilot" → Stripe Payment Link → checkout
5. After payment → thank-you page

---

## What to post (your link to share)
After Step 3, your link is:
```
https://YOUR-USERNAME.github.io/content-ai-lead-machine/
```

Post it where contractors hang out: Facebook groups, trade forums, local business pages, email your network. The machine converts visitors into leads — but **you drive the traffic**.

---

## Honest notes
- **No sales promised.** The machine is ready; sales depend on traffic and offer.
- **Stripe activates on first customer.** Add the Payment Link when you're ready to take money.
- **No prices or stats invented.** The 45% AI-usage stat is from BrightLocal (cited on the page). Your pilot price is yours to set.
- **Nothing spent.** GitHub Pages is free. Stripe takes ~2.9% + 30¢ only when someone pays. Formspree free tier covers 50 leads/month.

---

## Need to add the real server-side grader later?
If you want the machine to actually fetch and scan their website (robots.txt, sitemap, schema), you'll need a tiny backend host (Railway, Render, Fly, etc.) and can use `server.mjs` from the earlier build. For now, the client-side self-assessment works completely free on GitHub Pages.
