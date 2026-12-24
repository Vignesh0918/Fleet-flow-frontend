import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../services/firebase';
import { getCurrentUser, registerProfile } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProfile = useCallback(async () => {
    try {
      const response = await getCurrentUser();
      const profile = response?.data?.user || null;
      setUserProfile(profile);
      return profile;
    } catch (err) {
      if (err.status === 401 && auth?.currentUser) {
        try {
          const fallbackName =
            auth.currentUser.displayName ||
            (auth.currentUser.email ? auth.currentUser.email.split('@')[0] : 'FleetFlow User');
          const regResponse = await registerProfile({ fullName: fallbackName });
          const syncedProfile = regResponse?.data?.user || null;
          setUserProfile(syncedProfile);
          setError(null);
          return syncedProfile;
        } catch (regErr) {
          setUserProfile(null);
          setError(regErr.message);
          return null;
        }
      }
      setUserProfile(null);
      setError(err.message);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setError(null);

      if (user) {
        await fetchProfile();
      } else {
        setUserProfile(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, [fetchProfile]);

  const login = useCallback(async (email, password) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase authentication is not configured.');
    }
    setError(null);
    const credential = await signInWithEmailAndPassword(auth, email, password);
    setFirebaseUser(credential.user);
    const profile = await fetchProfile();
    return { firebaseUser: credential.user, userProfile: profile };
  }, [fetchProfile]);

  const register = useCallback(async ({ fullName, email, password, phoneNumber }) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase authentication is not configured.');
    }
    setError(null);
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    if (fullName) {
      await updateProfile(credential.user, { displayName: fullName });
    }
    try {
      await sendEmailVerification(credential.user);
    } catch (verifyErr) {
      console.warn('Could not send verification email:', verifyErr);
    }
    const response = await registerProfile({
      fullName,
      phoneNumber: phoneNumber || undefined,
    });
    const profile = response?.data?.user || null;
    setFirebaseUser(credential.user);
    setUserProfile(profile);
    return { firebaseUser: credential.user, userProfile: profile };
  }, []);

  const logout = useCallback(async () => {
    if (!auth) {
      setFirebaseUser(null);
      setUserProfile(null);
      return;
    }
    setError(null);
    await signOut(auth);
    setFirebaseUser(null);
    setUserProfile(null);
  }, []);

  const resetPassword = useCallback(async (email) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase authentication is not configured.');
    }
    setError(null);
    await sendPasswordResetEmail(auth, email);
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth?.currentUser) {
      throw new Error('No authenticated user found.');
    }
    setError(null);
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth?.currentUser) {
      setUserProfile(null);
      return null;
    }
    return fetchProfile();
  }, [fetchProfile]);

  const value = {
    firebaseUser,
    userProfile,
    user: userProfile,
    loading,
    error,
    isFirebaseConfigured,
    login,
    register,
    logout,
    resetPassword,
    resendVerificationEmail,
    refreshProfile,
    refreshUser: refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}

export default AuthContext;
