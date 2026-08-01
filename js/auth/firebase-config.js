/**
 * firebase-config.js — Firebase SDK initialization
 * Will's Tech Store Authentication System
 * 
 * INSTRUCTIONS:
 * 1. Go to https://console.firebase.google.com
 * 2. Create a new project or select existing project
 * 3. Go to Project Settings > General > Your apps > Web app
 * 4. Register your app and copy the firebaseConfig object
 * 5. Replace the placeholder values below with your actual config
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import { getAuth, setPersistence, browserLocalPersistence } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

// Firebase configuration — REPLACE WITH YOUR ACTUAL CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyCacykTo1SYm2HH39qvm5nrTqyYCcN6JoQ",
  authDomain: "willstech-store.firebaseapp.com",
  projectId: "willstech-store",
  storageBucket: "willstech-store.firebasestorage.app",
  messagingSenderId: "38317233705",
  appId: "1:38317233705:web:2b84ebfcee90737bb9ee38"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication
const auth = getAuth(app);

// Set persistence to LOCAL (persists across browser sessions)
setPersistence(auth, browserLocalPersistence)
  .catch((error) => {
    console.error('[Firebase] Persistence error:', error);
  });

// Initialize Firestore (optional, for future user data storage)
const db = getFirestore(app);

// Export instances
export { app, auth, db };
export default app;
