<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/2cef5eac-ba3d-4c04-a16a-617d5731f980

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Run `npm run dev` for the frontend, or `netlify dev` to run it with the Netlify API routes.

Guest access does not require Firebase. To enable account sign-in and Firestore sync, set
`VITE_FIREBASE_CONFIG` to the Firebase **web app** configuration as a JSON object in `.env.local`
and in the Netlify build environment for the appropriate deploy contexts. The object must include
`apiKey`, `authDomain`, `projectId`, and `appId`. Include `firestoreDatabaseId` if the project uses
a named database. This is browser-visible configuration; never include service account secrets.

The chat and embedding functions use `GEMINI_API_KEY` on the server. Keep that variable out of
any browser-visible configuration.
