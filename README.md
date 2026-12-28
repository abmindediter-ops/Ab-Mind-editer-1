# AB Mind Editor

Premium responsive AI text-to-video website with a server-side fal.ai queue integration.

## Start
1. Install Node.js 20+.
2. Copy `.env.example` to `.env`.
3. Add your own fal API key to `FAL_KEY` in `.env` (never put it in browser code or share it in chat).
4. Run `npm install`
5. Run `npm start`
6. Open `http://localhost:3000`

## Engine
Default model: `fal-ai/ltx-2.3/text-to-video/fast`.
The backend submits jobs to fal's queue, polls the provider status endpoint and retrieves the completed MP4 URL. Model input is validated server-side. Set `FAL_MODEL` to another compatible fal model if you change the request schema.

## Important costs
This is a real paid inference integration, not a free unlimited engine. Check the provider's live pricing and terms before enabling public users. The current LTX Fast model page lists 1080p at $0.06 per second; rates can change. Add authentication, per-user quotas, rate limiting, abuse prevention and payment/budget controls before public launch.

## Production checklist
- Use HTTPS.
- Store `FAL_KEY` only in server environment secrets.
- Replace in-memory job storage with a database/Redis for production.
- Add user login and generation limits.
- Consider proxying completed video files to your own object storage because provider media URLs may expire.
- Configure deployment host to run the Node server and serve the `public` folder.
