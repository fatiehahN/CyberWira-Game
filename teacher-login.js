import { auth, db } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const form = document.querySelector(".auth-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
// Login attempt protection
const MAX_ATTEMPTS = 5;
const LOCK_TIME = 5 * 60 * 1000; // 5 minutes

let failedAttempts = 0;
let lockUntil = 0;

const LOCK_KEY = "cyberwira_educator_login_lock";

function getLoginLock() {
  try {
    const saved = JSON.parse(localStorage.getItem(LOCK_KEY));
    if (saved && saved.email === emailInput.value.trim().toLowerCase()) {
      failedAttempts = saved.attempts || 0;
      lockUntil = saved.lockUntil || 0;
    } else {
      failedAttempts = 0;
      lockUntil = 0;
    }
  } catch {
    failedAttempts = 0;
    lockUntil = 0;
  }
}

function saveLoginLock() {
  localStorage.setItem(LOCK_KEY, JSON.stringify({
    email: emailInput.value.trim().toLowerCase(),
    attempts: failedAttempts,
    lockUntil
  }));
}

function isLoginLocked() {
  getLoginLock();

  if (Date.now() < lockUntil) {
    const remaining = Math.ceil((lockUntil - Date.now()) / 60000);
    showMessage(
      `Too many failed attempts. Please try again in ${remaining} minute(s).`,
      true
    );
    return true;
  }

  if (lockUntil > 0) {
    failedAttempts = 0;
    lockUntil = 0;
    saveLoginLock();
  }

  return false;
}

function recordFailedAttempt() {
  failedAttempts++;

  if (failedAttempts >= MAX_ATTEMPTS) {
    lockUntil = Date.now() + LOCK_TIME;
    saveLoginLock();

    showMessage(
      "Too many failed login attempts. Your login is locked for 5 minutes.",
      true
    );
  } else {
    saveLoginLock();

    showMessage(
      `Incorrect email or password. Attempt ${failedAttempts} of ${MAX_ATTEMPTS}.`,
      true
    );
  }
}

// Feedback message
const message = document.createElement("p");
message.style.marginTop = "15px";
message.style.fontWeight = "600";
form.appendChild(message);

function showMessage(text, isError = false) {
  message.textContent = text;
  message.style.color = isError ? "#dc2626" : "#15803d";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

const email = emailInput.value.trim();
const password = passwordInput.value;

// Check whether login is locked
if (isLoginLocked()) {
  return;
}

loginButton.disabled = true;
showMessage("Signing in...");

  try {
    // 1. Authenticate teacher
    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const teacherUID = credential.user.uid;

    // 2. Retrieve teacher information
    const teacherRef = doc(db, "teachers", teacherUID);
    const teacherSnapshot = await getDoc(teacherRef);

    if (!teacherSnapshot.exists()) {
      await signOut(auth);
      throw new Error("Teacher account not found.");
    }

    const teacherData = teacherSnapshot.data();

// 3. Check administrator approval
const teacherStatus = String(teacherData.status || "").toLowerCase();
if (teacherStatus !== "approved") {
    await signOut(auth);
    if (teacherStatus === "pending") {
        throw new Error(
            "Your registration is still pending administrator approval."
        );
    }
    if (teacherStatus === "rejected") {
        throw new Error(
            "Your registration was not approved. Please contact the administrator."
        );
    }
    throw new Error(
        "Your account is not authorised to access the dashboard."
    );
}

    // Reset failed attempts after successful authentication
    failedAttempts = 0;
    lockUntil = 0;
    localStorage.removeItem(LOCK_KEY);
    // 4. Redirect to dashboard
    window.location.href = "teacher-dashboard.html";

  } catch (error) {
    console.error("Teacher login error:", error);

    let errorMessage = error.message;

 if (
  error.code === "auth/invalid-credential" ||
  error.code === "auth/wrong-password" ||
  error.code === "auth/user-not-found"
) {
  recordFailedAttempt();
  return;

} else if (error.code === "auth/invalid-email") {
  showMessage("Please enter a valid email address.", true);
  return;

} else if (error.code === "auth/too-many-requests") {
  showMessage("Too many attempts. Please try again later.", true);
  return;
}

showMessage(error.message, true);

  } finally {
    loginButton.disabled = false;
  }
});