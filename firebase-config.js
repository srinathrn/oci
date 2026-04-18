/* =========================================================================
 * Sahi OCI — firebase-config.js
 * -------------------------------------------------------------------------
 * Central Firebase configuration + app initialization.
 *
 * Exposes on window:
 *   - window.firebaseApp        (FirebaseApp)
 *   - window.firebaseAuth       (Auth)
 *   - window.firebaseDb         (Firestore)
 *   - window.googleAuthProvider (GoogleAuthProvider)
 *   - window.sahiOCI            (namespaced helpers — see app.js)
 *
 * Every HTML page loads this file BEFORE app.js, using type="module".
 *
 * Security note:
 *   The apiKey below is a public identifier — it is safe to ship in
 *   client code. Actual security is enforced by:
 *     (a) Firebase Authentication on every request, and
 *     (b) The rules in firestore.rules which require request.auth.uid
 *         to match the document owner.
 *   Do NOT add service-account keys or admin credentials to this file.
 * ========================================================================= */

import { initializeApp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* -------------------------------------------------------------------------
 * Your Firebase project config.
 * Regenerate values in: Firebase Console → Project Settings → Your apps.
 * ------------------------------------------------------------------------- */
export const firebaseConfig = {
  apiKey: "AIzaSyDoOIWmoPiVNbznxdu7Q7o5c-oXDDZFlFI",
  authDomain: "my-awesome-project-3c39b.firebaseapp.com",
  projectId: "my-awesome-project-3c39b",
  storageBucket: "my-awesome-project-3c39b.firebasestorage.app",
  messagingSenderId: "780748835628",
  appId: "1:780748835628:web:6fea953112304fdbed7a89",
  measurementId: "G-9E998VWS4Q"
};

/* -------------------------------------------------------------------------
 * Google OAuth client for Drive (drive.file scope only).
 * Filled in during the Google Cloud Console setup — see README.md.
 * The `drive.file` scope limits our access to ONLY files the user
 * explicitly opens or creates with Sahi OCI. It cannot read anything else.
 * ------------------------------------------------------------------------- */
export const googleOAuthClientId = "780748835628-bo0h2tap4negbfs44bdv05hlgttmnkmv.apps.googleusercontent.com"; // e.g. "780748835628-xxxxxxxx.apps.googleusercontent.com"
export const googleDriveScope    = "https://www.googleapis.com/auth/drive.file";

/* -------------------------------------------------------------------------
 * Initialize Firebase once, reuse everywhere.
 * ------------------------------------------------------------------------- */
const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

// Keep the user signed in across tabs and browser restarts.
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn("[Sahi OCI] Could not set auth persistence:", err);
});

/* -------------------------------------------------------------------------
 * Expose to non-module scripts (inline handlers, legacy snippets).
 * ------------------------------------------------------------------------- */
window.firebaseApp         = app;
window.firebaseAuth        = auth;
window.firebaseDb          = db;
window.googleAuthProvider  = googleProvider;
window.googleOAuthClientId = googleOAuthClientId;
window.googleDriveScope    = googleDriveScope;

export { app, auth, db, googleProvider };
