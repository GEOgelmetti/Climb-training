# Automatic sync for Crux

**For a group of friends, follow the [multi-user Strava guide](STRAVA.md) instead.** The private pairing key described below is for one owner only.

Your plans, actual exercise results and comments stay in your browser. The optional online service fetches recent activity summaries even when Crux is closed. One service is for one person. Friends can import your plan without access to your accounts.

**Do not send a pairing key or provider secret in chat, add it to GitHub, or include it in a shared plan.** Use a password manager. The Worker address is public. The pairing key gives access to all summaries and settings for that Worker.

## 1. Put the service online

Do this once. You can use the completed calendar and player without it.

1. Create a [Cloudflare account](https://dash.cloudflare.com/sign-up) and verify your email. In **Workers & Pages**, choose a workers.dev subdomain if prompted. No personal website domain is needed.
2. On the Windows PC where Crux was built, open the project folder and double-click **Setup-Crux.cmd**. Keep the window open. The script uses the prepared deployment tool or falls back to Node.js and npx. If you need Node.js, install the [LTS release](https://nodejs.org/) and reopen the script.
3. Sign in to your own Cloudflare account in the browser and allow Wrangler to deploy Workers. Follow any prompts for the free workers.dev address. The script deploys the code in the backend folder, provisions private storage and sets a random secret named **CRUX_KEY**. If the deployment fails, read the message before retrying.
4. Save the printed HTTPS address ending in **workers.dev** and the private pairing key in your password manager. Running setup again rotates your key. For routine code updates use `npx wrangler deploy --config backend/wrangler.jsonc` from the project directory.
5. On each device, open [Crux](https://geogelmetti.github.io/Climb-training/) and choose **Logbook → Automatic sync**. Enter the address and pairing key and tap **Pair this device**. The first screen lists providers that need setup. No provider password goes into Crux.

### Browser-only alternative

Use [Deploy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/GEOgelmetti/Climb-training/tree/main/backend) and follow the prompts to deploy a private copy of the backend. Set **CRUX_KEY** yourself using a password manager to generate a random 64-character alphanumeric value. The Worker rejects all requests until this is set. Use steps 4 and 5 above. [Cloudflare deployment guide](https://developers.cloudflare.com/workers/platform/deploy-buttons/).

## 2. Add provider secrets

Choose the provider you actually use first. In the [Cloudflare dashboard](https://dash.cloudflare.com/), go to **Workers & Pages → your Crux Worker → Settings → Variables and Secrets → Add**. Select **Secret** for each value below, enter the exact name, paste the value, then save and deploy. Use the same Worker for all three. Return to **Logbook → Automatic sync → Refresh now** after changing the settings. [Cloudflare secret settings](https://developers.cloudflare.com/workers/configuration/secrets/).

### Garmin Connect

1. Sign in to [Garmin Connect Web](https://connect.garmin.com/app/settings/personalApiToken). Open **Personal API Key** in Settings. Use your own Garmin account.
2. Accept Garmin’s terms and select a key lifetime. Create the key and store it immediately. Garmin shows it once.
3. In Cloudflare, save it as **GARMIN_KEY**.
4. Open Automatic sync in Crux and select **Connect Garmin**. Sync your watch to Garmin Connect. Return to Crux and refresh after the recording appears in Connect.
5. Replace the secret when the key expires. This is Garmin’s personal read-only access. Sending workouts directly to the Garmin calendar or supporting many other users requires separate [Garmin developer access](https://developer.garmin.com/gc-developer-program/overview/). See [Garmin’s Personal API FAQ](https://developer.garmin.com/gc-developer-program/personal/personal-faq/).

### Strava

1. Sign in to [Strava API settings](https://www.strava.com/settings/api). Strava currently requires a subscription to create an API app. New apps initially work for their owner only. See [getting started](https://developers.strava.com/docs/getting-started/) and [athlete limits](https://developers.strava.com/docs/rate-limits/).
2. Create a dedicated app. Use a descriptive name such as **Crux personal climbing log**, your real contact details, and website `https://geogelmetti.github.io/Climb-training/`. For **Authorization Callback Domain**, enter just your Worker hostname, for example `crux-sync-geo191009525.YOUR-SUBDOMAIN.workers.dev`. Omit https, path and trailing slash. If a full redirect URL is requested, use your Worker address followed by `/callback/Strava`.
3. Copy the **Client ID** and **Client Secret** to Cloudflare secrets **STRAVA_ID** and **STRAVA_SECRET**.
4. In Crux select **Connect Strava** and authorize reading your activities. Approve access to private activities if you want private recordings included. Return to the same browser or installed app that you paired. Refresh once if needed.
5. The Worker attempts to register the [Strava webhook](https://developers.strava.com/docs/webhooks/) itself. A separate application avoids a conflict with another service’s subscription. If you see a webhook warning, check for a pre-existing subscription in your developer account. The connector reads recordings and does not publish new activities to Strava.

### Suunto

1. Review the [Suunto partner program](https://www.suunto.com/partners/welcome-partners/) and apply through [Suunto API Zone](https://apizone.suunto.com/). Describe the intended use accurately, including that it is personal if applicable. Suunto selects partners and may decline individual projects.
2. After approval, follow the [Suunto quick start](https://apizone.suunto.com/how-to-start). Subscribe to the developer integration API. In your profile configure the OAuth app and secret. Set the exact redirect URI to your Worker address followed by `/callback/Suunto` with that capitalization.
3. Add the client ID as **SUUNTO_ID**, client secret as **SUUNTO_SECRET** and the primary integration subscription key as **SUUNTO_SUBSCRIPTION**. These last two are different.
4. Select **Connect Suunto** in Crux and allow workout access. Sync the watch in Suunto App.
5. If you cannot obtain partner access, enable [Suunto → Strava](https://support.strava.com/en-us/articles/15401781-suunto-app-and-strava) in Suunto App and use the Strava connector above. [Garmin → Strava](https://support.strava.com/en-us/articles/15401903-garmin-and-strava) also works as an alternative. With this route Crux sees recordings as Strava activities.

## 3. Check your first recording

- When active, the service checks providers about every 15 minutes. It keeps up to 50 recent summaries per provider from the last 30 days. A failed fetch keeps the last successful snapshot until replaced or disconnected. Crux checks on opening, returning to the foreground and about every five minutes while visible. Use **Refresh now** to request a fresh check. Provider requests have a one-minute cooldown.
- The recording date is calculated in the device’s local time zone. Crux attempts automatic linking when a day contains one session and one eligible climbing recording with similar duration. The duration difference must be within 15 minutes or 40% of your session length, whichever is larger. Overlapping copies from different providers are grouped by start time and duration.
- When there are multiple possible matches, open **Register as done** or **Edit actuals** and select a recording. You can also use **Automatic sync → Recent recordings → Choose session**. A watch cannot establish which grade or weight you actually completed. Review the right-hand column yourself.
- Your private Worker stores provider credentials, refreshed tokens and recent summaries. The browser stores its pairing key and your attached summaries. No exercise logs or GPS tracks are sent from Crux to this service. **Disconnect** removes cached summaries and tokens for that provider from the Worker. Remove its configured secrets and revoke access with the provider to fully disconnect. **Unpair device** only removes the pairing key from this browser. Downloading a plan does not back up your logbook.

## Verification

Run `node --test engine.test.mjs backend/worker.test.mjs` and `node smoke.cjs`. Provider responses and device readings are simulated in these tests. Check a real recording with each configured account after deployment.
