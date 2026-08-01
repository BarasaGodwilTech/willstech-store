/**
 * firestore-service.js — Complete Firestore data management
 * Will's Tech Store — Production-Ready Account Management
 * 
 * All user data stored in Firestore for cross-device synchronization.
 * No localStorage — everything persists to the cloud.
 */

import { db } from '../auth/firebase-config.js';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc,
  collection, getDocs, addDoc, query, where,
  orderBy, limit, serverTimestamp, arrayUnion, arrayRemove
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

const FirestoreService = {

  // ── Helpers ──────────────────────────────────────────────
  _userRef(uid) { return doc(db, 'users', uid); },
  _colRef(uid, col) { return collection(db, 'users', uid, col); },
  _docRef(uid, col, docId) { return doc(db, 'users', uid, col, docId); },

  _generateId() {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  },

  // ── PROFILE ──────────────────────────────────────────────
  async getProfile(uid) {
    const snap = await getDoc(this._userRef(uid));
    if (!snap.exists()) return null;
    return snap.data();
  },

  async updateProfile(uid, data) {
    await updateDoc(this._userRef(uid), {
      ...data,
      updatedAt: serverTimestamp()
    });
  },

  async getAccountStats(uid) {
    const [profile, orders, wishlist, addresses, paymentMethods] = await Promise.all([
      this.getProfile(uid),
      this.getOrders(uid),
      this.getWishlist(uid),
      this.getAddresses(uid),
      this.getPaymentMethods(uid)
    ]);

    const totalSpent = orders.reduce((s, o) => s + (o.total || 0), 0);
    const memberSince = profile?.createdAt?.toDate?.()?.toISOString() || new Date().toISOString();
    const orderCount = orders.length;

    let tier;
    if (orderCount >= 20) tier = { name: 'Platinum', icon: '💎', color: '#e5e4e2' };
    else if (orderCount >= 10) tier = { name: 'Gold', icon: '🏆', color: '#ffd700' };
    else if (orderCount >= 5) tier = { name: 'Silver', icon: '🥈', color: '#c0c0c0' };
    else tier = { name: 'Bronze', icon: '🥉', color: '#cd7f32' };

    // Account completion
    let completion = 0;
    if (profile?.displayName) completion += 20;
    if (profile?.phone) completion += 20;
    if (profile?.photoURL) completion += 20;
    if (addresses.length > 0) completion += 20;
    if (paymentMethods.length > 0) completion += 20;

    return {
      totalOrders: orderCount,
      totalSpent,
      wishlistItems: wishlist.length,
      savedAddresses: addresses.length,
      savedPaymentMethods: paymentMethods.length,
      memberSince,
      tier,
      completion
    };
  },

  // ── ADDRESSES ────────────────────────────────────────────
  async getAddresses(uid) {
    const snap = await getDocs(this._colRef(uid, 'addresses'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  async getAddress(uid, addressId) {
    const snap = await getDoc(this._docRef(uid, 'addresses', addressId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  },

  async addAddress(uid, data) {
    const id = this._generateId();
    const addresses = await this.getAddresses(uid);

    const address = {
      ...data,
      isDefault: addresses.length === 0 ? true : (data.isDefault || false),
      createdAt: serverTimestamp()
    };

    // If setting as default, unset others
    if (address.isDefault) {
      for (const a of addresses) {
        if (a.type === address.type && a.isDefault) {
          await updateDoc(this._docRef(uid, 'addresses', a.id), { isDefault: false });
        }
      }
    }

    await setDoc(this._docRef(uid, 'addresses', id), address);
    return { id, ...address };
  },

  async updateAddress(uid, addressId, data) {
    await updateDoc(this._docRef(uid, 'addresses', addressId), {
      ...data,
      updatedAt: serverTimestamp()
    });
  },

  async deleteAddress(uid, addressId) {
    const address = await this.getAddress(uid, addressId);
    if (!address) return;

    await deleteDoc(this._docRef(uid, 'addresses', addressId));

    // If it was default, set another as default
    if (address.isDefault) {
      const remaining = await this.getAddresses(uid);
      const sameType = remaining.filter(a => a.type === address.type);
      if (sameType.length > 0) {
        await updateDoc(this._docRef(uid, 'addresses', sameType[0].id), { isDefault: true });
      }
    }
  },

  async setDefaultAddress(uid, addressId, type) {
    const addresses = await this.getAddresses(uid);
    for (const a of addresses) {
      if (a.type === type) {
        await updateDoc(this._docRef(uid, 'addresses', a.id), { isDefault: a.id === addressId });
      }
    }
  },

  // ── ORDERS ───────────────────────────────────────────────
  async getOrders(uid) {
    const snap = await getDocs(query(this._colRef(uid, 'orders'), orderBy('createdAt', 'desc')));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  async getOrder(uid, orderId) {
    const snap = await getDoc(this._docRef(uid, 'orders', orderId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  },

  async createOrder(uid, data) {
    const id = this._generateId();
    const order = {
      ...data,
      id,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      statusHistory: [{
        status: 'pending',
        timestamp: new Date().toISOString(),
        note: 'Order placed'
      }]
    };
    await setDoc(this._docRef(uid, 'orders', id), order);
    return order;
  },

  async updateOrderStatus(uid, orderId, status, note = '') {
    const order = await this.getOrder(uid, orderId);
    if (!order) return false;

    const history = order.statusHistory || [];
    history.push({ status, timestamp: new Date().toISOString(), note });

    await updateDoc(this._docRef(uid, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
      statusHistory: history
    });
    return true;
  },

  async cancelOrder(uid, orderId, reason = '') {
    const order = await this.getOrder(uid, orderId);
    if (!order || order.status !== 'pending') return false;
    return this.updateOrderStatus(uid, orderId, 'cancelled', reason || 'Cancelled by user');
  },

  // ── WISHLIST ─────────────────────────────────────────────
  async getWishlist(uid) {
    const snap = await getDoc(this._userRef(uid));
    return snap.exists() ? (snap.data().wishlist || []) : [];
  },

  async isInWishlist(uid, productId) {
    const wishlist = await this.getWishlist(uid);
    return wishlist.includes(productId);
  },

  async addToWishlist(uid, productId) {
    await updateDoc(this._userRef(uid), {
      wishlist: arrayUnion(productId)
    });
  },

  async removeFromWishlist(uid, productId) {
    await updateDoc(this._userRef(uid), {
      wishlist: arrayRemove(productId)
    });
  },

  async toggleWishlist(uid, productId) {
    const isIn = await this.isInWishlist(uid, productId);
    if (isIn) {
      await this.removeFromWishlist(uid, productId);
    } else {
      await this.addToWishlist(uid, productId);
    }
    return !isIn;
  },

  // ── PAYMENT METHODS ──────────────────────────────────────
  async getPaymentMethods(uid) {
    const snap = await getDocs(this._colRef(uid, 'paymentMethods'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  async addPaymentMethod(uid, data) {
    const id = this._generateId();
    const methods = await this.getPaymentMethods(uid);

    // Mask card number
    if (data.cardNumber) {
      data.last4 = data.cardNumber.slice(-4);
      delete data.cardNumber;
    }

    const method = {
      ...data,
      isDefault: methods.length === 0 ? true : (data.isDefault || false),
      createdAt: serverTimestamp()
    };

    if (method.isDefault) {
      for (const m of methods) {
        if (m.isDefault) {
          await updateDoc(this._docRef(uid, 'paymentMethods', m.id), { isDefault: false });
        }
      }
    }

    await setDoc(this._docRef(uid, 'paymentMethods', id), method);
    return { id, ...method };
  },

  async deletePaymentMethod(uid, methodId) {
    const methods = await this.getPaymentMethods(uid);
    const method = methods.find(m => m.id === methodId);
    if (!method) return;

    await deleteDoc(this._docRef(uid, 'paymentMethods', methodId));

    if (method.isDefault) {
      const remaining = methods.filter(m => m.id !== methodId);
      if (remaining.length > 0) {
        await updateDoc(this._docRef(uid, 'paymentMethods', remaining[0].id), { isDefault: true });
      }
    }
  },

  async setDefaultPaymentMethod(uid, methodId) {
    const methods = await this.getPaymentMethods(uid);
    for (const m of methods) {
      await updateDoc(this._docRef(uid, 'paymentMethods', m.id), { isDefault: m.id === methodId });
    }
  },

  // ── PREFERENCES ──────────────────────────────────────────
  async getPreferences(uid) {
    const snap = await getDoc(this._userRef(uid));
    if (!snap.exists()) return this._defaultPreferences();
    return snap.data().preferences || this._defaultPreferences();
  },

  async updatePreferences(uid, preferences) {
    await updateDoc(this._userRef(uid), {
      preferences,
      updatedAt: serverTimestamp()
    });
  },

  _defaultPreferences() {
    return {
      notifications: {
        orderConfirmations: true,
        shippingUpdates: true,
        priceDrops: true,
        newArrivals: false,
        promotions: false,
        newsletter: true
      },
      privacy: {
        profileVisibility: 'private',
        orderHistoryVisibility: 'private',
        searchHistory: true
      }
    };
  },

  // ── ACTIVITY / SECURITY ──────────────────────────────────
  async recordLogin(uid, details = {}) {
    const ref = this._docRef(uid, 'activity', 'loginHistory');
    const snap = await getDoc(ref);

    const entry = {
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      ...details
    };

    if (snap.exists()) {
      const logins = snap.data().logins || [];
      logins.unshift(entry);
      await updateDoc(ref, { logins: logins.slice(0, 10) });
    } else {
      await setDoc(ref, { logins: [entry] });
    }
  },

  async getLoginHistory(uid) {
    const snap = await getDoc(this._docRef(uid, 'activity', 'loginHistory'));
    return snap.exists() ? (snap.data().logins || []) : [];
  },

  // ── DATA EXPORT / DELETE ─────────────────────────────────
  async exportAllData(uid) {
    const [profile, addresses, orders, wishlist, paymentMethods, preferences] = await Promise.all([
      this.getProfile(uid),
      this.getAddresses(uid),
      this.getOrders(uid),
      this.getWishlist(uid),
      this.getPaymentMethods(uid),
      this.getPreferences(uid)
    ]);

    return { profile, addresses, orders, wishlist, paymentMethods, preferences };
  },

  async deleteAllUserData(uid) {
    // Delete subcollections
    const subcols = ['addresses', 'orders', 'paymentMethods', 'activity'];
    for (const col of subcols) {
      const snap = await getDocs(this._colRef(uid, col));
      for (const d of snap.docs) {
        await deleteDoc(d.ref);
      }
    }
    // Delete main user doc
    await deleteDoc(this._userRef(uid));
  }
};

window.FirestoreService = FirestoreService;
export default FirestoreService;
