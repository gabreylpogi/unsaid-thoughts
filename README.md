# Unsaid Thoughts

People leave anonymous notes for someone, each with a song attached. Anyone can browse the notes or search for their own name. Notes with a Spotify link play in an embedded Spotify player.

The site is plain HTML and JavaScript with no build step. Notes are stored in Firebase Firestore, and the site is served by Firebase Hosting.

```
docs/index.html          page and styles
docs/app.js              app logic (Firestore reads/writes)
docs/firebase-config.js  your Firebase project keys (fill this in)
firestore.rules            who can read/write notes
firebase.json              hosting + rules config
```

## Setup (about 10 minutes)

1. Go to https://console.firebase.google.com and create a project (you can skip Analytics).
2. Go to **Build → Firestore Database → Create database**, start in **production mode**, and pick a region close to your users.
3. Go to **Project settings → Your apps → Web (</>)** and register an app. Copy the `firebaseConfig` values into `docs/firebase-config.js`.
4. Install the CLI and log in (you need Node.js):

```bash
npm install -g firebase-tools
```

```bash
firebase login
```

5. From this folder, link your project and deploy the site and rules:

```bash
firebase use --add
```

```bash
firebase deploy
```

The site is live at `https://<project-id>.web.app`. To use your own domain, go to **Hosting → Add custom domain** in the console.

## Run locally

```bash
firebase serve
```

This uses your real Firestore database. Open http://localhost:5000.

## Rules

`firestore.rules` lets anyone read notes and add a note, but the site can't edit or delete them. Each note is checked for field sizes, an `open.spotify.com/track/` link (or no link), and the server's timestamp. To remove a note, delete it in **Firestore Database** in the console.

## Known limits

- Anyone can post without signing in, so spam is possible. If it becomes a problem, turn on **App Check** in the Firebase console.
- Search runs in the browser over the newest 300 notes. See the `shortcut:` comment in `app.js`.
- The Spotify link check appears in both `app.js` and `firestore.rules`. If you change one, change the other to match.
