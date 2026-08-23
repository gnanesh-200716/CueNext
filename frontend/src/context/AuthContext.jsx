import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, isFirebaseConfigured } from "../lib/firebase";
import {
  signInUser,
  signUpUser,
  signInWithGoogle as googleSignInService,
  signOutUser,
  sendPasswordReset,
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isConfigured] = useState(() => isFirebaseConfigured());

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setLoading(false);
      },
      (error) => {
        console.error("[CineMatch] Auth state listener error:", error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const signIn = async (email, password) => {
    const userResult = await signInUser(email, password);
    setUser(userResult);
    return userResult;
  };

  const signUp = async (email, password, fullName) => {
    const userResult = await signUpUser(email, password, fullName);
    setUser(userResult);
    return userResult;
  };

  const signInWithGoogle = async () => {
    const userResult = await googleSignInService();
    setUser(userResult);
    return userResult;
  };

  const signOut = async () => {
    await signOutUser();
    setUser(null);
  };

  const resetPassword = async (email) => {
    await sendPasswordReset(email);
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isConfigured,
    // Method names
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    resetPassword,
    // Aliases requested in requirements
    login: signIn,
    signup: signUp,
    loginWithGoogle: signInWithGoogle,
    logout: signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
