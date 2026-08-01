/**
 * auth-service.js — Centralized authentication service
 * Will's Tech Store Authentication System
 * 
 * Provides all authentication operations with Firebase Auth.
 * Exposed to window.AuthService for use across all pages.
 */

import { auth, db } from './firebase-config.js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

/**
 * Authentication Service
 * Centralized authentication logic with all auth operations
 */
const AuthService = {
  /**
   * Sign up with email and password
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {string} displayName - User display name
   * @returns {Promise<Object>} User object
   */
  async signUp(email, password, displayName) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Update user profile with display name
      await updateProfile(user, {
        displayName: displayName
      });

      // Create user document in Firestore
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        displayName: displayName,
        photoURL: user.photoURL || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      return user;
    } catch (error) {
      throw this._handleError(error);
    }
  },

  /**
   * Sign in with email and password
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<Object>} User object
   */
  async signIn(email, password) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return userCredential.user;
    } catch (error) {
      throw this._handleError(error);
    }
  },

  /**
   * Sign in with Google OAuth
   * @returns {Promise<Object>} User object
   */
  async signInWithGoogle() {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account'
      });
      
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;

      // Create or update user document in Firestore
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        await setDoc(userDocRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      } else {
        // Update last login
        await updateDoc(userDocRef, {
          updatedAt: new Date().toISOString()
        });
      }

      return user;
    } catch (error) {
      throw this._handleError(error);
    }
  },

  /**
   * Sign out current user
   * @returns {Promise<void>}
   */
  async signOut() {
    try {
      await signOut(auth);
      // Clear user-specific localStorage data
      this._clearUserData();
    } catch (error) {
      throw this._handleError(error);
    }
  },

  /**
   * Send password reset email
   * @param {string} email - User email
   * @returns {Promise<void>}
   */
  async resetPassword(email) {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error) {
      throw this._handleError(error);
    }
  },

  /**
   * Update user profile (display name, photo URL)
   * @param {Object} userData - { displayName, photoURL }
   * @returns {Promise<void>}
   */
  async updateProfile(userData) {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('No user logged in');

      await updateProfile(user, userData);

      // Update Firestore
      await updateDoc(doc(db, 'users', user.uid), {
        ...userData,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      throw this._handleError(error);
    }
  },

  /**
   * Update user password
   * @param {string} currentPassword - Current password
   * @param {string} newPassword - New password
   * @returns {Promise<void>}
   */
  async updatePassword(currentPassword, newPassword) {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('No user logged in');

      // Re-authenticate user before changing password
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // Update password
      await updatePassword(user, newPassword);
    } catch (error) {
      throw this._handleError(error);
    }
  },

  /**
   * Get current authenticated user
   * @returns {Object|null} User object or null
   */
  getCurrentUser() {
    return auth.currentUser;
  },

  /**
   * Listen to authentication state changes
   * @param {Function} callback - Callback function(user)
   * @returns {Function} Unsubscribe function
   */
  onAuthStateChanged(callback) {
    return onAuthStateChanged(auth, callback);
  },

  /**
   * Delete user account
   * @returns {Promise<void>}
   */
  async deleteAccount() {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('No user logged in');

      // Re-authenticate before deleting
      // Note: In production, you should prompt for password again
      const userId = user.uid;

      // Delete user document from Firestore
      // Note: This requires proper Firestore security rules
      try {
        await deleteDoc(doc(db, 'users', userId));
      } catch (firestoreError) {
        console.warn('[Auth] Could not delete Firestore document:', firestoreError);
      }

      // Delete user account
      await deleteUser(user);

      // Clear user data
      this._clearUserData();
    } catch (error) {
      throw this._handleError(error);
    }
  },

  /**
   * Handle Firebase errors and return user-friendly messages
   * @param {Error} error - Firebase error
   * @returns {Error} User-friendly error
   * @private
   */
  _handleError(error) {
    const errorMessages = {
      'auth/email-already-in-use': 'This email is already registered.',
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/operation-not-allowed': 'This operation is not allowed. Please contact support.',
      'auth/weak-password': 'Password should be at least 6 characters.',
      'auth/user-disabled': 'This account has been disabled. Please contact support.',
      'auth/user-not-found': 'No account found with this email.',
      'auth/wrong-password': 'Incorrect password. Please try again.',
      'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
      'auth/network-request-failed': 'Network error. Please check your connection.',
      'auth/popup-closed-by-user': 'Sign-in popup was closed before completing.',
      'auth/cancelled-popup-request': 'Sign-in was cancelled.',
      'auth/popup-blocked': 'Popup was blocked by browser. Please allow popups.',
      'auth/requires-recent-login': 'Please log in again to perform this action.',
      'auth/invalid-credential': 'Invalid email or password.'
    };

    const code = error.code || 'auth/unknown';
    const message = errorMessages[code] || 'An unexpected error occurred. Please try again.';
    
    console.error('[Auth Error]', code, error.message);
    return new Error(message);
  },

  /**
   * Clear user-specific localStorage data on logout
   * @private
   */
  _clearUserData() {
    const keysToRemove = [];
    
    // Find all keys that start with willstech- prefix
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('willstech-')) {
        keysToRemove.push(key);
      }
    }

    // Remove user-specific keys
    keysToRemove.forEach(key => localStorage.removeItem(key));
  }
};

// Expose to global scope
window.AuthService = AuthService;

export default AuthService;
