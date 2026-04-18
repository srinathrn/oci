# Sahi OCI

A production-grade, multi-page website that walks US residents through the
entire OCI (Overseas Citizen of India) application — checklist, guide,
tracker, resources — with Firebase Auth and Firestore for per-user progress,
and user-owned Google Drive for documents.

---

## File layout

```
.
├── index.html            Landing page (public)
├── guide.html            Long-form friendly walkthrough (public)
├── checklist.html        Interactive dependency-aware checklist (auth'd)
├── tracker.html          Dashboard — progress, timeline, vault (auth'd)
├── resources.html        Consulates, BLS, apostille offices, fees (public)
├── login.html            Email/password + Google sign-in (public)
├── firebase-config.js    Firebase init + OAuth constants
├── app.js                Shared auth, nav, Firestore helpers, Drive upload
├── checklist-data.js     All checklist items as structured data
├── styles.css            Small custom animations (shimmer, confetti, etc.)
├── firestore.rules       Security rules — user-scoped access only
└── README.md             You are here
```

No build step. No bundler. Vanilla JS with ES modules and Tailwind CDN.
Everything works opened directly from Firebase Hosting.

---

## 1. Firebase setup

Your `firebaseConfig` is already wired into `firebase-config.js`. Two things
remain to enable on the Firebase side:

### a) Enable Authentication providers

In Firebase Console → **Authentication** → **Sign-in method**:

1. Enable **Email/Password**
2. Enable **Google** (set a support email)

### b) Enable Firestore and deploy security rules

In Firebase Console → **Firestore Database** → **Create database**:

1. Pick a region (nam5 US multi-region is a good default).
2. Start in **production mode** — our rules are strict by design.

Then deploy our security rules from your terminal:

```bash
# One-time install of the Firebase CLI
npm install -g firebase-tools
firebase login

# Already in the project
firebase deploy --only firestore:rules
```

Verify in the console under **Firestore → Rules** that the new rules match
`firestore.rules` in this repo. The rules guarantee:

- Reads/writes require authentication (`request.auth != null`).
- A signed-in user can only read/write under `/users/{their own uid}/*`.
- Writes must pass shape validation (status enum, bounded string lengths).
- `/users` is not listable — no one can enumerate other users.

---

## 2. Google Drive (drive.file scope) setup

Users can optionally connect Google Drive so their OCI documents upload to
their own `OCI Documents/` folder instead of our servers. We use the narrow
`drive.file` scope, which means our app can only see files the user opens
or creates with us — not their entire Drive.

### a) Enable the Drive API

1. Open <https://console.cloud.google.com/>.
2. Make sure you're in the project that matches your Firebase project.
3. Navigate to **APIs & Services → Library**.
4. Search **Google Drive API** → **Enable**.

### b) Configure the OAuth consent screen

1. **APIs & Services → OAuth consent screen**.
2. User type: **External** (so any user's Google account can connect).
3. Fill in app name (`Sahi OCI`), support email, and developer contact email.
4. **Scopes** → add `https://www.googleapis.com/auth/drive.file`.
5. **Test users** → add your own Gmail while the app is in "Testing".
   (To launch publicly, submit for verification — the `drive.file` scope is
   in the non-sensitive tier and approval is typically fast.)

### c) Create an OAuth 2.0 Client ID

1. **APIs & Services → Credentials → Create credentials → OAuth client ID**.
2. Application type: **Web application**.
3. Authorized JavaScript origins:
   - `http://localhost:5000` (Firebase emulator default)
   - `https://my-awesome-project-3c39b.web.app`
   - `https://my-awesome-project-3c39b.firebaseapp.com`
   - Your custom domain, if any.
4. Authorized redirect URIs: same as above.
5. Save — copy the generated Client ID.

### d) Plug the Client ID into `firebase-config.js`

Edit `firebase-config.js`:

```js
export const googleOAuthClientId = "780748835628-xxxxxxxxxxxx.apps.googleusercontent.com";
```

That's it — `app.js` loads the Google Identity Services library on demand and
requests a `drive.file` token the first time a user clicks
**Connect Google Drive** on the checklist page.

---

## 3. Local development

Because this project uses ES modules and Firebase SDKs, you cannot just
open `index.html` via `file://`. Serve it over HTTP:

```bash
# Option A: Firebase emulator (recommended — serves on localhost:5000)
firebase emulators:start --only hosting

# Option B: any static server
npx http-server . -p 5000
# or
python3 -m http.server 5000
```

Then open <http://localhost:5000>.

---

## 4. Deploy to Firebase Hosting

Your `firebase.json` is already configured to serve the current directory:

```json
{
  "hosting": {
    "public": ".",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"]
  }
}
```

Deploy with:

```bash
firebase deploy --only hosting
```

Firebase gives you a free SSL cert and HTTPS by default. You'll get a URL
like `https://my-awesome-project-3c39b.web.app`.

---

## 5. Security overview

- **Firebase Auth** on every page that handles user data
  (checklist.html, tracker.html). Public pages do not touch user data.
- **Firestore security rules** enforce that only the owner can read or write
  their own documents. Attempting cross-user access returns `PERMISSION_DENIED`.
- **Input sanitization** on every user-editable field (notes are stripped of
  control characters and capped at 4000 chars before write).
- **Content-Security-Policy** meta tag on every HTML page restricts script,
  style, connect, and frame sources to known origins.
- **HTTPS-only** — enforced by Firebase Hosting automatically.
- **Google Drive** uses the `drive.file` scope, so Sahi OCI cannot read any
  file the user hasn't explicitly opened with us.
- **No analytics, no third-party trackers.**

---

## 6. Data model

```
/users/{uid}                      profile
  displayName, email, photoURL,
  jurisdiction, driveFolderId,
  createdAt, updatedAt

/users/{uid}/checklist/{itemId}   per-item progress
  status ∈ {not_started,in_progress,done,blocked}
  notes (<=4000 chars)
  driveFileId, driveFileUrl, driveFileName
  completedAt, updatedAt

/users/{uid}/meta/{docId}         optional lightweight caches
```

All fields have shape validation in `firestore.rules`.

---

## 7. Customization cheat sheet

- **Add a checklist item:** edit `checklist-data.js`. Give it a unique `id`,
  pick the phase, set `order`, and optionally list `dependsOn` IDs.
- **Change branding colors:** edit the `tailwind.config` block in each HTML
  file (the `saffron` and `navy` scales).
- **Change the brand name:** search/replace `Sahi OCI` across the HTML files.
- **Add another consulate or apostille state:** extend the `CONSULATES`,
  `STATE_TO_CONSULATE`, and `APOSTILLE` arrays in `resources.html`.

---

## 8. Known limitations

- **Drive token lifetime is ~1 hour.** Users will occasionally be re-prompted
  to re-authorize Drive. This is a platform constraint — implementing refresh
  tokens requires server-side state, which we've deliberately avoided.
- **No offline mode.** Firestore's offline persistence is available but we
  don't enable it by default because the checklist is small and online usage
  is simpler to reason about.
- **Fees in `resources.html` are cached 2025 values.** They should be treated
  as estimates and verified against the official sources on each submission.

---

## 9. License & disclaimer

This project is a personal/educational tool. It is not affiliated with the
Government of India, BLS International, or any consulate. Always verify
current requirements with your consulate before submitting any OCI packet.
Nothing in this project constitutes legal advice.
