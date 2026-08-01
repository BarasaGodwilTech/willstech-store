/**
 * data-manager.js — Centralized user data management
 * Will's Tech Store Account Management System
 * 
 * Handles all user-specific data storage and retrieval using localStorage.
 * Provides namespaced storage per user to ensure data isolation.
 */

const DataManager = {
  // Storage key prefix
  PREFIX: 'willstech',
  
  /**
   * Get storage key with user namespace
   * @param {string} userId - Firebase user ID
   * @param {string} dataType - Type of data (profile, addresses, orders, etc.)
   * @returns {string} Namespaced storage key
   */
  getKey(userId, dataType) {
    return `${this.PREFIX}-${userId}-${dataType}`;
  },

  /**
   * Get data from storage
   * @param {string} userId - Firebase user ID
   * @param {string} dataType - Type of data
   * @param {*} defaultValue - Default value if not found
   * @returns {*} Stored data or default value
   */
  get(userId, dataType, defaultValue = null) {
    try {
      const key = this.getKey(userId, dataType);
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : defaultValue;
    } catch (error) {
      console.error(`[DataManager] Get error for ${dataType}:`, error);
      return defaultValue;
    }
  },

  /**
   * Set data in storage
   * @param {string} userId - Firebase user ID
   * @param {string} dataType - Type of data
   * @param {*} data - Data to store
   */
  set(userId, dataType, data) {
    try {
      const key = this.getKey(userId, dataType);
      localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error(`[DataManager] Set error for ${dataType}:`, error);
      throw error;
    }
  },

  /**
   * Remove data from storage
   * @param {string} userId - Firebase user ID
   * @param {string} dataType - Type of data
   */
  remove(userId, dataType) {
    try {
      const key = this.getKey(userId, dataType);
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`[DataManager] Remove error for ${dataType}:`, error);
    }
  },

  /**
   * Update specific fields in an object
   * @param {string} userId - Firebase user ID
   * @param {string} dataType - Type of data
   * @param {Object} updates - Fields to update
   */
  update(userId, dataType, updates) {
    const current = this.get(userId, dataType, {});
    const updated = { ...current, ...updates };
    this.set(userId, dataType, updated);
  },

  /**
   * Add item to array
   * @param {string} userId - Firebase user ID
   * @param {string} dataType - Type of data (must be array)
   * @param {*} item - Item to add
   * @returns {boolean} Success status
   */
  addTo(userId, dataType, item) {
    try {
      const array = this.get(userId, dataType, []);
      if (!Array.isArray(array)) {
        throw new Error(`${dataType} is not an array`);
      }
      array.push(item);
      this.set(userId, dataType, array);
      return true;
    } catch (error) {
      console.error(`[DataManager] AddTo error for ${dataType}:`, error);
      return false;
    }
  },

  /**
   * Remove item from array by ID or predicate
   * @param {string} userId - Firebase user ID
   * @param {string} dataType - Type of data (must be array)
   * @param {string|Function} idOrPredicate - ID string or predicate function
   * @returns {boolean} Success status
   */
  removeFrom(userId, dataType, idOrPredicate) {
    try {
      const array = this.get(userId, dataType, []);
      if (!Array.isArray(array)) {
        throw new Error(`${dataType} is not an array`);
      }
      
      const predicate = typeof idOrPredicate === 'function' 
        ? idOrPredicate 
        : (item) => item.id === idOrPredicate;
      
      const filtered = array.filter(item => !predicate(item));
      this.set(userId, dataType, filtered);
      return true;
    } catch (error) {
      console.error(`[DataManager] RemoveFrom error for ${dataType}:`, error);
      return false;
    }
  },

  /**
   * Update item in array by ID
   * @param {string} userId - Firebase user ID
   * @param {string} dataType - Type of data (must be array)
   * @param {string} itemId - Item ID to update
   * @param {Object} updates - Updates to apply
   * @returns {boolean} Success status
   */
  updateIn(userId, dataType, itemId, updates) {
    try {
      const array = this.get(userId, dataType, []);
      if (!Array.isArray(array)) {
        throw new Error(`${dataType} is not an array`);
      }
      
      const index = array.findIndex(item => item.id === itemId);
      if (index === -1) return false;
      
      array[index] = { ...array[index], ...updates };
      this.set(userId, dataType, array);
      return true;
    } catch (error) {
      console.error(`[DataManager] UpdateIn error for ${dataType}:`, error);
      return false;
    }
  },

  /**
   * Get all user data for export
   * @param {string} userId - Firebase user ID
   * @returns {Object} All user data
   */
  exportAll(userId) {
    const dataTypes = ['profile', 'addresses', 'orders', 'wishlist', 'paymentMethods', 'preferences', 'activity'];
    const exportData = {};
    
    dataTypes.forEach(type => {
      exportData[type] = this.get(userId, type, type === 'addresses' || type === 'orders' || type === 'wishlist' || type === 'paymentMethods' ? [] : {});
    });
    
    return exportData;
  },

  /**
   * Clear all user data (for account deletion)
   * @param {string} userId - Firebase user ID
   */
  clearAll(userId) {
    const dataTypes = ['profile', 'addresses', 'orders', 'wishlist', 'paymentMethods', 'preferences', 'activity', 'cart'];
    
    dataTypes.forEach(type => {
      this.remove(userId, type);
    });
    
    // Also clear legacy cart key
    localStorage.removeItem(`${this.PREFIX}-cart-${userId}`);
  },

  /**
   * Merge guest cart with user cart on login
   * @param {string} userId - Firebase user ID
   */
  mergeGuestCart(userId) {
    try {
      const guestCart = JSON.parse(sessionStorage.getItem('willstech-guest-cart') || '[]');
      const userCartKey = this.getKey(userId, 'cart');
      const userCart = JSON.parse(localStorage.getItem(userCartKey) || '[]');
      
      // Merge: add guest items to user cart, avoid duplicates
      guestCart.forEach(guestItem => {
        const existing = userCart.find(item => item.id === guestItem.id);
        if (existing) {
          // Update quantity if product exists
          existing.quantity += guestItem.quantity;
        } else {
          // Add new item
          userCart.push(guestItem);
        }
      });
      
      localStorage.setItem(userCartKey, JSON.stringify(userCart));
      sessionStorage.removeItem('willstech-guest-cart');
      
      return userCart;
    } catch (error) {
      console.error('[DataManager] Cart merge error:', error);
      return [];
    }
  },

  /**
   * Record user activity (login, etc.)
   * @param {string} userId - Firebase user ID
   * @param {string} activityType - Type of activity
   * @param {Object} details - Activity details
   */
  recordActivity(userId, activityType, details = {}) {
    const activity = this.get(userId, 'activity', { logins: [], actions: [] });
    
    const entry = {
      type: activityType,
      timestamp: new Date().toISOString(),
      ...details
    };
    
    if (activityType === 'login') {
      activity.logins = activity.logins || [];
      activity.logins.unshift(entry);
      // Keep only last 10 logins
      activity.logins = activity.logins.slice(0, 10);
    } else {
      activity.actions = activity.actions || [];
      activity.actions.unshift(entry);
      // Keep last 50 actions
      activity.actions = activity.actions.slice(0, 50);
    }
    
    this.set(userId, 'activity', activity);
  },

  /**
   * Get user statistics
   * @param {string} userId - Firebase user ID
   * @returns {Object} User stats
   */
  getStats(userId) {
    const orders = this.get(userId, 'orders', []);
    const wishlist = this.get(userId, 'wishlist', []);
    const addresses = this.get(userId, 'addresses', []);
    const paymentMethods = this.get(userId, 'paymentMethods', []);
    
    return {
      totalOrders: orders.length,
      totalSpent: orders.reduce((sum, order) => sum + (order.total || 0), 0),
      wishlistItems: wishlist.length,
      savedAddresses: addresses.length,
      savedPaymentMethods: paymentMethods.length,
      memberSince: this.getMemberSince(userId),
      accountCompletion: this.calculateAccountCompletion(userId)
    };
  },

  /**
   * Get member since date (first login)
   * @param {string} userId - Firebase user ID
   * @returns {string} ISO date string
   */
  getMemberSince(userId) {
    const activity = this.get(userId, 'activity', {});
    if (activity.logins && activity.logins.length > 0) {
      return activity.logins[activity.logins.length - 1].timestamp;
    }
    return new Date().toISOString();
  },

  /**
   * Calculate account completion percentage
   * @param {string} userId - Firebase user ID
   * @returns {number} Completion percentage (0-100)
   */
  calculateAccountCompletion(userId) {
    const profile = this.get(userId, 'profile', {});
    const addresses = this.get(userId, 'addresses', []);
    const paymentMethods = this.get(userId, 'paymentMethods', []);
    
    let score = 0;
    const checks = [
      !!profile.displayName, // 20%
      !!profile.phone,       // 20%
      addresses.length > 0,  // 20%
      paymentMethods.length > 0, // 20%
      !!profile.photoURL     // 20%
    ];
    
    checks.forEach(check => {
      if (check) score += 20;
    });
    
    return score;
  },

  /**
   * Get user tier based on order count
   * @param {string} userId - Firebase user ID
   * @returns {Object} { tier, color, icon }
   */
  getUserTier(userId) {
    const orders = this.get(userId, 'orders', []);
    const count = orders.length;
    
    if (count >= 20) {
      return { tier: 'Platinum', color: '#e5e4e2', icon: '💎' };
    } else if (count >= 10) {
      return { tier: 'Gold', color: '#ffd700', icon: '🏆' };
    } else if (count >= 5) {
      return { tier: 'Silver', color: '#c0c0c0', icon: '🥈' };
    } else {
      return { tier: 'Bronze', color: '#cd7f32', icon: '🥉' };
    }
  }
};

// Expose to global scope
window.DataManager = DataManager;

export default DataManager;
