# HSBC Premier Online Banking (Standalone Web App)

This application is a 100% standalone client-side React + Vite web app. It requires **no backend server, no API keys, and no AI Studio runtime**—everything runs directly in the browser with `localStorage` persistence.

## Build the Standalone Production Site

```bash
npm install
npm run build
```

This generates a complete, self-contained static website inside the `dist/` folder using portable relative asset paths (`./assets/...`).

## Get Your Own Live Web Link (Free Hosting Options)

1. **Netlify Drop (Fastest — No Git Required)**
   - Run `npm run build`.
   - Go to [app.netlify.com/drop](https://app.netlify.com/drop) and drag and drop the `dist/` folder.
   - You immediately get a live `https://....netlify.app` link.

2. **Vercel**
   - Push this project to GitHub and import it on [vercel.com](https://vercel.com), or run `npx vercel --prod` in the project folder.
   - `vercel.json` is already pre-configured (`npm run build` → `dist`).

3. **Cloudflare Pages / GitHub Pages**
   - Build command: `npm run build`
   - Output directory: `dist`
   - Relative asset paths (`base: './'`) are pre-configured so the site works on both custom domains and subpath URLs.
