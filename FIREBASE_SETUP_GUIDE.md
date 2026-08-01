# Firebase Authentication Setup Guide

## Complete Setup Instructions for Will's Tech Store

This guide will walk you through setting up Firebase Authentication for your Will's Tech Store website.

---

## Step 1: Create a Firebase Project

1. **Go to Firebase Console**
   - Visit: https://console.firebase.google.com
   - Sign in with your Google account

2. **Create a New Project**
   - Click "Add project" or "Create a project"
   - Enter project name: `willstech-store` (or your preferred name)
   - Click "Continue"

3. **Configure Google Analytics** (Optional)
   - Enable or disable Google Analytics
   - Click "Continue"

4. **Create Project**
   - Wait for the project to be created
   - Click "Continue" when ready

---

## Step 2: Register Your Web App

1. **Add Firebase to Your Web App**
   - In the Firebase console, click the **Web icon** (`</>`) in the project overview
   - Enter app nickname: `Will's Tech Store Web`
   - **Do NOT** check "Also set up Firebase Hosting" (you're using GitHub Pages)
   - Click "Register app"

2. **Copy Your Firebase Configuration**
   - You'll see a `firebaseConfig` object like this:
   ```javascript
   const firebaseConfig = {
     apiKey: "AIza...",
     authDomain: "your-project-id.firebaseapp.com",
     projectId: "your-project-id",
     storageBucket: "your-project-id.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123"
   };
   ```
   - **Copy this entire object** - you'll need it in the next step

---

## Step 3: Update Firebase Configuration in Your Code

1. **Open the Firebase Config File**
   - Navigate to: `js/auth/firebase-config.js`

2. **Replace the Placeholder Config**
   ```javascript
   // FIND THIS SECTION (lines 16-24):
   const firebaseConfig = {
     apiKey: "YOUR_API_KEY",
     authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_PROJECT_ID.appspot.com",
     messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
     appId: "YOUR_APP_ID",
     measurementId: "YOUR_MEASUREMENT_ID"
   };

   // REPLACE WITH YOUR ACTUAL CONFIG:
   const firebaseConfig = {
     apiKey: "AIzaSy...",  // Your actual API key
     authDomain: "willstech-store.firebaseapp.com",  // Your authDomain
     projectId: "willstech-store",  // Your projectId
     storageBucket: "willstech-store.appspot.com",  // Your storageBucket
     messagingSenderId: "123456789012",  // Your messagingSenderId
     appId: "1:123456789012:web:abc123def456",  // Your appId
     measurementId: "G-ABC123DEF4"  // Your measurementId (if provided)
   };
   ```

3. **Save the File**

---

## Step 4: Enable Authentication Providers

1. **Go to Authentication**
   - In Firebase console, click **"Authentication"** in the left sidebar
   - Click **"Get started"**

2. **Enable Email/Password Authentication**
   - Click on the **"Sign-in method"** tab
   - Click on **"Email/Password"**
   - Toggle **"Enable"** to ON
   - Click **"Save"**

3. **Enable Google Authentication**
   - Still in the "Sign-in method" tab
   - Click on **"Google"**
   - Toggle **"Enable"** to ON
   - Enter your **Project support email** (your email address)
   - Click **"Save"**

---

## Step 5: Add Authorized Domains

1. **Go to Settings**
   - In Authentication, click the **"Settings"** tab
   - Scroll to **"Authorized domains"**

2. **Add Your Domains**
   - Click **"Add domain"**
   - Add these domains:
     - `localhost` (for local testing)
     - `yourdomain.com` (your production domain)
     - `barasagodwiltech.github.io` (if using GitHub Pages)
   
3. **Note**: `localhost` is already added by default

---

## Step 6: Set Up Firestore Database (Optional but Recommended)

1. **Go to Firestore Database**
   - Click **"Firestore Database"** in the left sidebar
   - Click **"Create database"**

2. **Choose Start Mode**
   - Select **"Start in test mode"** (for development)
   - OR select **"Start in production mode"** (for live sites)
   - Click **"Next"**

3. **Choose Location**
   - Select a location closest to your users (e.g., `us-central` or `eur3`)
   - Click **"Enable"**

4. **Set Up Security Rules**
   - Go to the **"Rules"** tab
   - Replace the default rules with these:

   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       
       // Users can only read/write their own data
       match /users/{userId} {
         allow read: if request.auth != null;
         allow write: if request.auth != null && request.auth.uid == userId;
       }
       
       // Orders are private to each user
       match /orders/{orderId} {
         allow read, write: if request.auth != null && 
                              resource.data.userId == request.auth.uid;
       }
       
       // Products are publicly readable
       match /products/{productId} {
         allow read: if true;
         allow write: if request.auth != null;
       }
     }
   }
   ```

   - Click **"Publish"**

---

## Step 7: Test Your Setup

### Local Testing

1. **Start a Local Server**
   ```bash
   # Using Python 3
   python -m http.server 8000
   
   # OR using Node.js
   npx serve .
   
   # OR using PHP
   php -S localhost:8000
   ```

2. **Open Your Browser**
   - Visit: `http://localhost:8000`
   - Try these tests:
     - ✅ Create a new account
     - ✅ Log in with email/password
     - ✅ Log in with Google
     - ✅ Access account dashboard
     - ✅ Update profile
     - ✅ Log out
     - ✅ Try checkout without logging in (should redirect to login)

### Production Testing

1. **Deploy to GitHub Pages** (if applicable)
   ```bash
   git add .
   git commit -m "Add Firebase authentication"
   git push origin main
   ```

2. **Test on Live Site**
   - Visit your live URL
   - Repeat all tests from local testing

---

## Step 8: Configure Firebase Security Rules (Production)

Once you're ready for production, update your Firestore rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users collection
    match /users/{userId} {
      // Users can read all user profiles
      allow read: if request.auth != null;
      // Users can only update their own profile
      allow update: if request.auth != null && request.auth.uid == userId;
      // Only authenticated users can create profiles
      allow create: if request.auth != null && request.auth.uid == userId;
      // No one can delete user profiles
      allow delete: if false;
    }
    
    // Orders collection
    match /orders/{orderId} {
      // Users can only read/write their own orders
      allow read, write: if request.auth != null && 
                           resource.data.userId == request.auth.uid;
    }
    
    // Products collection
    match /products/{productId} {
      // Anyone can read products
      allow read: if true;
      // Only authenticated users can write (admin only in production)
      allow write: if request.auth != null;
    }
  }
}
```

---

## Common Issues & Solutions

### Issue 1: "auth/unauthorized-domain" Error

**Problem**: You get an error about unauthorized domain when testing.

**Solution**:
1. Go to Firebase Console → Authentication → Settings
2. Add your domain to "Authorized domains"
3. Wait 1-2 minutes and refresh

---

### Issue 2: Google Sign-In Not Working

**Problem**: Google OAuth popup closes immediately or shows error.

**Solution**:
1. Make sure Google provider is enabled in Firebase Console
2. Check that you've added your domain to authorized domains
3. Ensure you're testing on `localhost` or an authorized domain
4. Clear browser cache and cookies

---

### Issue 3: "Firebase: Error (auth/invalid-api-key)" 

**Problem**: Invalid API key error on page load.

**Solution**:
1. Double-check your `firebaseConfig` in `js/auth/firebase-config.js`
2. Make sure you copied the entire config object from Firebase Console
3. Ensure there are no typos or missing quotes

---

### Issue 4: Profile Photo Not Showing

**Problem**: User avatar doesn't appear in header.

**Solution**:
1. Check browser console for errors
2. Make sure you're logged in
3. Google sign-in should automatically provide a photo URL
4. For email/password users, photo upload is coming in future updates

---

### Issue 5: Cart Data Lost After Login

**Problem**: Cart items disappear when you log in.

**Solution**:
- This is expected behavior - cart is now user-specific
- Items added before login are in the anonymous cart
- After login, you'll see the cart for that specific user
- Future enhancement: Merge anonymous cart with user cart on login

---

## Firebase Pricing

### Free Tier (Spark Plan)
- ✅ Authentication: 10K users/month
- ✅ Firestore: 1GB storage, 50K reads/day
- ✅ Hosting: 10GB storage, 360MB/day transfer
- ✅ More than enough for Will's Tech Store

### Pay-as-you-go (Blaze Plan)
- Only if you exceed free tier limits
- Very affordable for small e-commerce sites

---

## Next Steps

1. ✅ Set up Firebase project
2. ✅ Enable authentication providers
3. ✅ Update firebase-config.js
4. ✅ Test locally
5. ✅ Deploy to production
6. 🔄 Add email verification (optional)
7. 🔄 Add password reset custom email template (optional)
8. 🔄 Set up order history in Firestore
9. 🔄 Add wishlist sync across devices
10. 🔄 Implement admin dashboard

---

## Support

- **Firebase Documentation**: https://firebase.google.com/docs/auth
- **Firebase Console**: https://console.firebase.google.com
- **Community Support**: https://firebase.google.com/support

---

## Security Best Practices

1. ✅ Never commit Firebase config to public repos (it's okay for client-side apps)
2. ✅ Use Firebase Security Rules to protect data
3. ✅ Enable email verification for new accounts
4. ✅ Implement rate limiting for password reset
5. ✅ Monitor authentication logs in Firebase Console
6. ✅ Use HTTPS in production (GitHub Pages provides this automatically)
7. ✅ Regularly review authorized domains

---

## Success Checklist

- [ ] Firebase project created
- [ ] Web app registered in Firebase
- [ ] Firebase config updated in code
- [ ] Email/Password authentication enabled
- [ ] Google authentication enabled
- [ ] Authorized domains added
- [ ] Firestore database created (optional)
- [ ] Security rules configured
- [ ] Local testing complete
- [ ] Production deployment complete
- [ ] All auth flows tested successfully

---

**Congratulations!** Your Firebase authentication system is now set up and ready to use! 🎉
