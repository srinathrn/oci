/* =========================================================================
 * Sahi OCI — app.js
 * -------------------------------------------------------------------------
 * Shared client code used by every page:
 *   - Auth state listener + nav rendering
 *   - Input sanitization
 *   - Firestore helpers (scoped to the current user only)
 *   - Google Drive (drive.file) OAuth + file upload helpers
 *   - Toast notifications
 *   - Confetti on checklist item completion
 *
 * Depends on firebase-config.js being loaded first (as type="module").
 * ========================================================================= */

import { auth, db, googleProvider }
  from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc, getDoc, setDoc, collection, getDocs,
  serverTimestamp, deleteField
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* -------------------------------------------------------------------------
 * Constants
 * ------------------------------------------------------------------------- */

const PUBLIC_PAGES  = ["index.html", "guide.html", "resources.html", "login.html", ""];
const AUTHED_PAGES  = ["checklist.html", "tracker.html"];

/* -------------------------------------------------------------------------
 * Input sanitization
 * -------------------------------------------------------------------------
 * We use textContent everywhere for user-entered data. This helper is for
 * the rare case where we need an HTML string (e.g. rich notes).
 * ------------------------------------------------------------------------- */
export function escapeHtml(value) {
  if (value == null) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function sanitizeNotes(value, maxLen = 4000) {
  if (typeof value !== "string") return "";
  // Strip control chars, trim, cap length.
  const cleaned = value.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim();
  return cleaned.slice(0, maxLen);
}

/* -------------------------------------------------------------------------
 * Toast notifications
 * ------------------------------------------------------------------------- */
export function toast(message, variant = "info", timeoutMs = 3500) {
  let container = document.getElementById("sahi-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "sahi-toast-container";
    container.className =
      "fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm";
    document.body.appendChild(container);
  }
  const colors = {
    info:    "bg-slate-900 text-white",
    success: "bg-emerald-600 text-white",
    warn:    "bg-amber-500 text-white",
    error:   "bg-rose-600 text-white"
  };
  const el = document.createElement("div");
  el.className =
    `${colors[variant] || colors.info} px-4 py-3 rounded-xl shadow-lg text-sm ` +
    "transition transform translate-x-4 opacity-0";
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => {
    el.classList.remove("translate-x-4", "opacity-0");
  });
  setTimeout(() => {
    el.classList.add("opacity-0");
    setTimeout(() => el.remove(), 300);
  }, timeoutMs);
}

/* -------------------------------------------------------------------------
 * Auth helpers
 * ------------------------------------------------------------------------- */

export async function signUpEmail(email, password, displayName) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName) await updateProfile(cred.user, { displayName });
  await ensureProfileDoc(cred.user);
  return cred.user;
}

export async function signInEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await ensureProfileDoc(cred.user);
  return cred.user;
}

export async function signInWithGoogle() {
  const cred = await signInWithPopup(auth, googleProvider);
  await ensureProfileDoc(cred.user);
  return cred.user;
}

export async function resetPassword(email) {
  return sendPasswordResetEmail(auth, email);
}

export async function signOutUser() {
  // Clear any cached Drive token on sign-out.
  sessionStorage.removeItem("sahi_drive_token");
  sessionStorage.removeItem("sahi_drive_token_expires");
  return signOut(auth);
}

async function ensureProfileDoc(user) {
  if (!user) return;
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      displayName: user.displayName || "",
      email: user.email || "",
      photoURL: user.photoURL || "",
      jurisdiction: "",
      driveFolderId: "",
      driveFolderName: "OCI Made Easy Documents",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }
}

export async function updateJurisdiction(uid, jurisdiction) {
  await setDoc(doc(db, "users", uid), {
    jurisdiction, updatedAt: serverTimestamp()
  }, { merge: true });
}

export async function getUserProfile(uid) {
  if (!uid) return null;
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

export async function setUserDriveFolder(uid, { driveFolderId, driveFolderName }) {
  await setDoc(doc(db, "users", uid), {
    driveFolderId: driveFolderId || "",
    driveFolderName: driveFolderName || "",
    updatedAt: serverTimestamp()
  }, { merge: true });
}

/* -------------------------------------------------------------------------
 * Firestore — checklist progress
 * ------------------------------------------------------------------------- */

export async function fetchProgressMap(uid) {
  const snap = await getDocs(collection(db, "users", uid, "checklist"));
  const map = {};
  snap.forEach(d => { map[d.id] = d.data(); });
  return map;
}

export async function saveChecklistItem(uid, itemId, patch) {
  const ref = doc(db, "users", uid, "checklist", itemId);
  // Normalize shape so it matches firestore.rules expectations.
  const payload = {
    status: patch.status ?? "not_started",
    notes: sanitizeNotes(patch.notes ?? ""),
    driveFileId: patch.driveFileId ?? "",
    driveFileUrl: patch.driveFileUrl ?? "",
    driveFileName: patch.driveFileName ?? "",
    completedAt: patch.status === "done"
      ? (patch.completedAt ?? serverTimestamp())
      : null,
    updatedAt: serverTimestamp()
  };
  await setDoc(ref, payload, { merge: true });
}

/* -------------------------------------------------------------------------
 * Google Drive (drive.file) OAuth
 * -------------------------------------------------------------------------
 * We use the Google Identity Services token client, which gives us a short-
 * lived access token for the single scope "drive.file". We request a new
 * token per session (it expires after ~1 hour). We never ask for a refresh
 * token on the client — that would require server-side state.
 * ------------------------------------------------------------------------- */

let _tokenClient = null;

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src; s.async = true;
    s.onload = resolve;
    s.onerror = () => reject(new Error("Failed to load " + src));
    document.head.appendChild(s);
  });
}

export async function initGoogleDrive() {
  await loadScriptOnce("https://accounts.google.com/gsi/client");
  await loadScriptOnce("https://apis.google.com/js/api.js");
  if (!window.googleOAuthClientId) {
    throw new Error(
      "Google OAuth client ID is not configured. " +
      "Set googleOAuthClientId in firebase-config.js — see README.md."
    );
  }
  if (!_tokenClient) {
    _tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: window.googleOAuthClientId,
      scope: window.googleDriveScope,
      callback: () => {} // replaced per-request
    });
  }
}

export function getCachedDriveToken() {
  const tok = sessionStorage.getItem("sahi_drive_token");
  const exp = Number(sessionStorage.getItem("sahi_drive_token_expires") || 0);
  if (tok && Date.now() < exp - 60_000) return tok;
  return null;
}

export function requestDriveToken({ prompt = "" } = {}) {
  return new Promise((resolve, reject) => {
    if (!_tokenClient) return reject(new Error("Drive not initialized"));
    _tokenClient.callback = (resp) => {
      if (resp.error) return reject(new Error(resp.error));
      sessionStorage.setItem("sahi_drive_token", resp.access_token);
      sessionStorage.setItem(
        "sahi_drive_token_expires",
        String(Date.now() + (resp.expires_in || 3600) * 1000)
      );
      resolve(resp.access_token);
    };
    _tokenClient.requestAccessToken({ prompt });
  });
}

export async function ensureDriveToken() {
  const cached = getCachedDriveToken();
  if (cached) return cached;
  await initGoogleDrive();
  return requestDriveToken({ prompt: "" });
}

/* -------------------------------------------------------------------------
 * Drive — find/create root folder "OCI Documents" and per-item subfolders.
 * ------------------------------------------------------------------------- */

async function driveFetch(path, token, opts = {}) {
  const resp = await fetch(`https://www.googleapis.com/drive/v3${path}`, {
    ...opts,
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(opts.headers || {})
    }
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Drive API ${resp.status}: ${text}`);
  }
  return resp.json();
}

async function findOrCreateFolder(name, parentId, token) {
  const q = encodeURIComponent(
    `name='${name.replace(/'/g, "\\'")}' ` +
    `and mimeType='application/vnd.google-apps.folder' ` +
    `and trashed=false ` +
    (parentId ? `and '${parentId}' in parents` : "")
  );
  const list = await driveFetch(`/files?q=${q}&fields=files(id,name)`, token);
  if (list.files && list.files.length) return list.files[0].id;

  const metadata = {
    name,
    mimeType: "application/vnd.google-apps.folder",
    ...(parentId ? { parents: [parentId] } : {})
  };
  const created = await driveFetch(`/files`, token, {
    method: "POST",
    body: JSON.stringify(metadata)
  });
  return created.id;
}

/**
 * Extract a Drive folder ID from a URL, share link, or raw ID.
 * Accepts things like:
 *   https://drive.google.com/drive/folders/<ID>
 *   https://drive.google.com/drive/u/1/folders/<ID>?usp=sharing
 *   https://drive.google.com/open?id=<ID>
 *   <ID>  (raw)
 */
export function extractDriveFolderId(input) {
  if (!input) return "";
  const s = String(input).trim();
  // folders/<id>
  const m1 = s.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (m1) return m1[1];
  // ?id=<id>
  const m2 = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m2) return m2[1];
  // raw ID (Drive IDs are typically 25+ alphanumeric chars)
  if (/^[a-zA-Z0-9_-]{16,}$/.test(s)) return s;
  return "";
}

/**
 * Validate that a Drive folder ID exists and is accessible under drive.file scope.
 * Note: drive.file is narrow — we can only access folders created by the app OR
 * folders the user explicitly granted via a Picker. Validation here is best-effort.
 *
 * Returns { ok, name, reason }.
 */
export async function validateDriveFolderId(folderId) {
  if (!folderId) return { ok: false, reason: "empty" };
  try {
    const token = await ensureDriveToken();
    const meta = await driveFetch(
      `/files/${encodeURIComponent(folderId)}?fields=id,name,mimeType,trashed`,
      token
    );
    if (meta.trashed)                               return { ok: false, reason: "trashed" };
    if (meta.mimeType !== "application/vnd.google-apps.folder")
                                                    return { ok: false, reason: "not_folder" };
    return { ok: true, name: meta.name, id: meta.id };
  } catch (err) {
    return { ok: false, reason: "not_accessible", err: String(err) };
  }
}

/**
 * Find or create a root-level folder with the given name, save to the user's
 * Firestore profile, and return the folder metadata.
 */
export async function setDriveFolderByName(uid, name) {
  const safeName = (name || "").trim() || "OCI Made Easy Documents";
  const token = await ensureDriveToken();
  const folderId = await findOrCreateFolder(safeName, null, token);
  await setUserDriveFolder(uid, {
    driveFolderId: folderId,
    driveFolderName: safeName
  });
  return { driveFolderId: folderId, driveFolderName: safeName };
}

/**
 * Set the user's Drive folder from a pasted URL or raw folder ID.
 * Validates the folder exists and is reachable.
 */
export async function setDriveFolderFromUrl(uid, urlOrId) {
  const folderId = extractDriveFolderId(urlOrId);
  if (!folderId) throw new Error("That doesn't look like a Drive folder URL or ID.");
  const check = await validateDriveFolderId(folderId);
  if (!check.ok) {
    if (check.reason === "not_accessible") {
      throw new Error(
        "We can't see that folder. With our 'drive.file' scope, we can only " +
        "access folders our app created. Try creating a new folder by name instead."
      );
    }
    if (check.reason === "not_folder") throw new Error("That ID isn't a folder.");
    if (check.reason === "trashed")    throw new Error("That folder is in the trash.");
    throw new Error("Folder validation failed.");
  }
  await setUserDriveFolder(uid, {
    driveFolderId: check.id,
    driveFolderName: check.name
  });
  return { driveFolderId: check.id, driveFolderName: check.name };
}

/**
 * Resolve the user's current "root" Drive folder. Priority:
 *   1. Explicit folderId passed in opts.
 *   2. Validated driveFolderId from the user profile (if accessible).
 *   3. Find/create a folder named driveFolderName (or default) at root.
 */
async function resolveRootDriveFolder(opts = {}) {
  const token = await ensureDriveToken();
  const { driveFolderId, driveFolderName } = opts;

  if (driveFolderId) {
    const check = await validateDriveFolderId(driveFolderId);
    if (check.ok) return { rootId: check.id, rootName: check.name, token };
  }

  const name = (driveFolderName || "").trim() || "OCI Made Easy Documents";
  const rootId = await findOrCreateFolder(name, null, token);
  return { rootId, rootName: name, token };
}

export async function ensureDriveFolders(itemId, opts = {}) {
  const { rootId, rootName, token } = await resolveRootDriveFolder(opts);
  const subId = await findOrCreateFolder(itemId, rootId, token);
  return { rootId, rootName, subId, token };
}

export async function uploadFileToDrive(itemId, file, opts = {}) {
  if (!file) throw new Error("No file selected");
  const { subId, token } = await ensureDriveFolders(itemId, opts);

  // Multipart upload: metadata + body.
  const metadata = { name: file.name, parents: [subId] };
  const boundary = "sahi_oci_" + Math.random().toString(36).slice(2);
  const delim = `\r\n--${boundary}\r\n`;
  const closeDelim = `\r\n--${boundary}--`;

  const reader = new FileReader();
  const body = await new Promise((resolve, reject) => {
    reader.onload = () => {
      const base64 = reader.result.split(",")[1];
      const multipart =
        delim +
        "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
        JSON.stringify(metadata) +
        delim +
        `Content-Type: ${file.type || "application/octet-stream"}\r\n` +
        `Content-Transfer-Encoding: base64\r\n\r\n` +
        base64 +
        closeDelim;
      resolve(multipart);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const resp = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink,name",
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`
      },
      body
    }
  );
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Drive upload failed ${resp.status}: ${text}`);
  }
  return resp.json(); // { id, webViewLink, name }
}

/* -------------------------------------------------------------------------
 * Confetti — small vanilla implementation (no library)
 * ------------------------------------------------------------------------- */
export function burstConfetti(x = window.innerWidth / 2, y = 60) {
  const canvas = document.createElement("canvas");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.className = "fixed inset-0 pointer-events-none z-[9998]";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const colors = ["#F59E0B", "#1E3A8A", "#10B981", "#EC4899", "#8B5CF6"];
  const N = 80;
  const parts = Array.from({ length: N }, () => ({
    x, y,
    vx: (Math.random() - 0.5) * 8,
    vy: Math.random() * -8 - 2,
    g: 0.25,
    r: Math.random() * 5 + 3,
    c: colors[Math.floor(Math.random() * colors.length)],
    a: 1
  }));
  let t = 0;
  (function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    parts.forEach(p => {
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.a -= 0.012;
      ctx.globalAlpha = Math.max(p.a, 0);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    t++;
    if (t < 120) requestAnimationFrame(step);
    else canvas.remove();
  })();
}

/* -------------------------------------------------------------------------
 * Navigation — render the top bar with sign-in state
 * ------------------------------------------------------------------------- */

function navLink(href, label, active) {
  const base = "px-3 py-2 rounded-lg text-sm font-medium transition";
  const on   = "text-slate-900 bg-saffron-50";
  const off  = "text-slate-600 hover:text-slate-900 hover:bg-slate-100";
  return `<a href="${href}" class="${base} ${active ? on : off}">${label}</a>`;
}

export function renderNav(user) {
  const nav = document.getElementById("sahi-nav");
  if (!nav) return;
  const path = (window.location.pathname.split("/").pop() || "index.html");
  const rightSide = user
    ? `
      <div class="flex items-center gap-2">
        <span class="hidden sm:inline text-sm text-slate-600 mr-2">
          ${escapeHtml(user.displayName || user.email)}
        </span>
        <button id="sahi-signout"
          class="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100">
          Sign out
        </button>
      </div>`
    : `
      <a href="login.html"
         class="px-4 py-2 rounded-lg text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800">
        Sign in
      </a>`;

  nav.innerHTML = `
    <div class="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
      <a href="index.html" class="flex items-center gap-2 group">
        <span class="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500
                     flex items-center justify-center text-white font-black shadow-sm
                     group-hover:scale-105 transition">S</span>
        <span class="font-bold text-lg text-slate-900 tracking-tight">
          Sahi <span class="text-amber-600">OCI</span>
        </span>
      </a>
      <div class="hidden md:flex items-center gap-1">
        ${navLink("guide.html",     "Guide",     path === "guide.html")}
        ${navLink("checklist.html", "Checklist", path === "checklist.html")}
        ${navLink("tracker.html",   "Tracker",   path === "tracker.html")}
        ${navLink("resources.html", "Resources", path === "resources.html")}
      </div>
      ${rightSide}
    </div>`;

  const signOutBtn = document.getElementById("sahi-signout");
  if (signOutBtn) {
    signOutBtn.addEventListener("click", async () => {
      await signOutUser();
      toast("Signed out", "info");
      window.location.href = "index.html";
    });
  }
}

/* -------------------------------------------------------------------------
 * Auth gate — redirects to login for authed pages
 * ------------------------------------------------------------------------- */

export function initAuthState({ required = false, onUser } = {}) {
  onAuthStateChanged(auth, (user) => {
    renderNav(user);
    if (required && !user) {
      // Preserve return path for post-login redirect.
      sessionStorage.setItem("sahi_returnTo", window.location.pathname.split("/").pop());
      window.location.href = "login.html";
      return;
    }
    if (onUser) onUser(user);
  });
}

/* -------------------------------------------------------------------------
 * Expose for inline handlers on non-module pages
 * ------------------------------------------------------------------------- */
window.sahiOCI = {
  // Auth
  signUpEmail, signInEmail, signInWithGoogle, signOutUser, resetPassword,
  initAuthState, renderNav,
  // Firestore
  fetchProgressMap, saveChecklistItem, updateJurisdiction,
  getUserProfile, setUserDriveFolder,
  // Drive
  initGoogleDrive, ensureDriveToken, uploadFileToDrive, ensureDriveFolders,
  validateDriveFolderId, extractDriveFolderId,
  setDriveFolderByName, setDriveFolderFromUrl,
  // Utils
  escapeHtml, sanitizeNotes, toast, burstConfetti
};
