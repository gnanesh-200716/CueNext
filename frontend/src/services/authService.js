import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { auth, googleProvider, isFirebaseConfigured } from "../lib/firebase";

/**
 * Maps Firebase Auth error codes to user-friendly messages.
 * Prevents raw technical error codes from degrading the user experience.
 */
export function mapAuthError(error) {
  if (!error) return "";

  if (!isFirebaseConfigured()) {
    return "Firebase Authentication is not configured yet. Please configure your Firebase credentials in frontend/.env.";
  }

  const code = error.code || "";
  const message = error.message || "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Please check your credentials and try again.";

    case "auth/email-already-in-use":
      return "An account already exists with this email. Please sign in instead.";

    case "auth/weak-password":
      return "Password must be at least 8 characters long.";

    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/popup-closed-by-user":
      return "Google sign-in was cancelled before completion.";

    case "auth/popup-blocked":
      return "The Google sign-in popup was blocked. Please allow popups for CineMatch.";

    case "auth/cancelled-popup-request":
      return "Only one Google sign-in popup can be open at a time.";

    case "auth/account-exists-with-different-credential":
      return "An account already exists with this email using a different sign-in provider.";

    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";

    case "auth/too-many-requests":
      return "Too many unsuccessful attempts. Access is temporarily locked. Please try again later or reset your password.";

    case "auth/network-request-failed":
      return "Network error. Please check your internet connection and try again.";

    case "auth/requires-recent-login":
      return "This action requires you to re-authenticate. Please sign in again.";

    case "auth/unauthorized-domain":
      return "This domain is not authorized for Firebase Auth. Add 'localhost' in Firebase Console > Authentication > Settings > Authorized domains.";

    case "auth/operation-not-allowed":
      return "This sign-in provider is not enabled in Firebase Console. Please enable it in Authentication > Sign-in method.";

    default:
      if (message && !message.startsWith("Firebase:")) {
        return message;
      }
      return "An unexpected authentication error occurred. Please try again.";
  }
}

/**
 * Sign up a new user with email, password, and display name.
 */
export async function signUpUser(email, password, fullName) {
  if (!isFirebaseConfigured() || !auth) {
    throw new Error(
      "Firebase is not configured. Please add your credentials to frontend/.env (see .env.example)."
    );
  }

  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (fullName && fullName.trim()) {
    try {
      await updateProfile(credential.user, {
        displayName: fullName.trim(),
      });
    } catch (profileError) {
      console.warn("Could not update user display name:", profileError);
    }
  }

  return credential.user;
}

/**
 * Sign in existing user with email and password.
 */
export async function signInUser(email, password) {
  if (!isFirebaseConfigured() || !auth) {
    throw new Error(
      "Firebase is not configured. Please add your credentials to frontend/.env (see .env.example)."
    );
  }

  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
}

/**
 * Sign in using Google popup provider.
 */
export async function signInWithGoogle() {
  if (!isFirebaseConfigured() || !auth || !googleProvider) {
    throw new Error(
      "Firebase Google Auth is not configured. Please add your credentials to frontend/.env and enable Google Provider in Firebase Console."
    );
  }

  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

/**
 * Sign out current user.
 */
export async function signOutUser() {
  if (!auth) return;
  await signOut(auth);
}

/**
 * Send password reset email.
 */
export async function sendPasswordReset(email) {
  if (!isFirebaseConfigured() || !auth) {
    throw new Error(
      "Firebase is not configured. Please add your credentials to frontend/.env (see .env.example)."
    );
  }

  await sendPasswordResetEmail(auth, email);
}
