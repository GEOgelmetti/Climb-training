# Set up Crux for a group of Strava athletes

Only the owner completes steps 1–4. Friends just open the new link, tap **Connect with Strava** and approve activity access. The existing GitHub Pages planner continues to work separately.

## 1. Put the shared app on Cloudflare

1. [Sign up for Cloudflare](https://dash.cloudflare.com/sign-up), verify your email and open the [dashboard](https://dash.cloudflare.com/). Start with Workers Free. If asked, choose a workers.dev subdomain. You do not need to buy a domain.
2. Open **Workers & Pages → Create application → GitHub**. If prompted, sign in to GitHub and give Cloudflare access to **GEOgelmetti/Climb-training** only. Select the repository and create a **Worker**.
3. Enter these [build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).

| Setting | Value |
|---|---|
| Worker name | `crux-training` |
| Production branch | `main` |
| Root directory | Repository root, leave the default |
| Build command | Leave blank |
| Deploy command | `npx --yes wrangler@4.174.0 deploy --config wrangler.jsonc` |
| Build variables | Leave empty |
| Non-production branch builds | Disable |

4. Choose **Save and Deploy**. The root configuration packages the app, deploys the server and creates its storage. The separate configuration under `backend/` and Setup-Crux.cmd are for the older personal version only.
5. Copy the full **HTTPS production URL** shown in the Worker overview. Example only — `https://crux-training.yourname.workers.dev`. Open yours. The page should say the owner needs to configure Strava. Keep this tab open.
6. Git integration can deploy future commits to main automatically. Only give repository write permissions to people you trust to operate your service. Protect both GitHub and Cloudflare accounts with two-factor authentication.

[Cloudflare Git setup](https://developers.cloudflare.com/workers/ci-cd/builds/) · [Workers Free limits](https://developers.cloudflare.com/workers/platform/pricing/)

## 2. Register one Strava app

1. Sign in with your own subscribed account at [Strava API settings](https://www.strava.com/settings/api). Review the [API terms](https://www.strava.com/legal/api). Use one dedicated API application for this shared service. A Strava app can have only one webhook subscription.
2. Provide your actual contact details. If asked for a logo, [download the Crux icon](https://raw.githubusercontent.com/GEOgelmetti/Climb-training/main/icon-512.png). Suggested fields follow.

| Field | What to enter |
|---|---|
| Name | Crux Climb Training |
| Category | Training, or the nearest available option |
| Website | Your full HTTPS Worker URL |
| Description | Personal climbing planner that privately matches an athlete’s own Strava activity summaries with their completed training sessions. |
| Authorization Callback Domain | Just your Worker hostname, e.g. `crux-training.yourname.workers.dev` without https, slash or path |
| Full redirect URL, only if requested | Your full HTTPS Worker URL followed by `/api/callback` |
| Privacy information | Your full HTTPS Worker URL followed by `/#privacy` on the signed-out screen |

3. Save. Find **Client ID** and **Client Secret**. Keep the secret private. You do not need to copy personal access tokens, refresh tokens or your Strava password.

## 3. Enter the two secrets

1. In Cloudflare, select **Workers & Pages → crux-training → Settings → Variables and Secrets**. Use the Worker runtime settings. Build variables will not work.
2. Choose **Add** and select **Secret**. Name the first one `STRAVA_ID` and paste the Client ID as its value.
3. Add a second **Secret** named `STRAVA_SECRET` with the Client Secret as its value.
4. Save and deploy. Never paste either value in a public file, issue or chat. No pairing key is used. See [Cloudflare secrets](https://developers.cloudflare.com/workers/configuration/secrets/).

## 4. Test and enable friends

1. Open the production Worker URL in Safari or Chrome. Tap **Connect with Strava**. Check the account and approve reading activities. Private activities are optional. Crux does not request write access.
2. Open **Logbook → Automatic sync** and wait for an update. Reopen the panel after the first minute if necessary. Check a recent recording for the correct date and duration. If there are multiple possible matches, use **Choose session**. No recording is invented for days when you did not use Strava.
3. In [Strava API settings](https://www.strava.com/settings/api), upgrade the configured app from single-player mode to **10 connected athletes total**, including you. Confirm your dashboard shows the new capacity before inviting others. [Strava requires review above 10](https://developers.strava.com/docs/rate-limits/).
4. Share only your production Worker URL. Friends open it and approve access with their own Strava account. No Cloudflare login or secret is needed. Anyone who knows the address can attempt to connect their own account, so share it privately to conserve slots.
5. Have one friend verify their account number and recent recordings. Their planner starts separately. Each person should see only their own feed. Use **Sign out** on a borrowed device. Use separate browser profiles on shared computers.

## What stays private

- Each account has a separate Cloudflare Durable Object. The server uses the athlete ID returned by Strava. A protected session cookie authenticates each browser. Provider tokens stay on the server. No user directory or cross-athlete sharing endpoint exists. The Cloudflare operator has administrative control over the service and its storage.
- The service fetches at most 50 recent activity summaries from the last 30 days. It requests [webhook updates](https://developers.strava.com/docs/webhooks/) automatically and retries imports on a roughly 30-minute schedule. Manual refresh has a 15-minute cooldown. Watch-to-Strava sync must already be enabled. This shared service connects to Strava only.
- Your plans, exercises and logs stay in the current browser under an account-specific storage key. They do not automatically move between browsers, installations, GitHub Pages or Cloudflare. Use **My plans → Share / export** on the old site and **My plans → Import plan** on the new one for a schedule. This excludes completed history. Keep the old site data. A change of domain or client secret also changes the local storage location.
- Opening the shared planner requires an online account check. Sign-in lasts up to 30 days. Sign-out invalidates this browser session. **Logbook → Automatic sync → Disconnect & delete sync data** removes the server account, signs out all devices and attempts to revoke the integration. Verify under [Strava My Apps](https://www.strava.com/settings/apps). The next scheduled check clears accounts with no valid sessions.
- To erase your device data, use **Privacy & installation → Clear local data** while signed in. Signing out alone leaves local plans on the device. Anyone with full access to your browser profile could inspect local storage. Keep personal notes off borrowed devices.

## Checks for maintainers

Run `node --test engine.test.mjs backend/worker.test.mjs backend/shared.test.mjs`. With Playwright and Edge installed, run `node shared-smoke.cjs` and `node smoke.cjs`. These use simulated accounts. Verify the actual Strava redirect, imports and revocation after you deploy.
