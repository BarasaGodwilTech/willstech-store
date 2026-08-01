/**
 * notifications.js — Notification preferences management
 * Will's Tech Store Account Management System
 */

const Notifications = {
  /**
   * Get notification preferences
   * @param {string} userId - Firebase user ID
   * @returns {Object} Preferences object
   */
  getPreferences(userId) {
    return DataManager.get(userId, 'preferences', this.getDefaultPreferences());
  },

  /**
   * Get default preferences
   * @returns {Object}
   */
  getDefaultPreferences() {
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
        profileVisibility: 'private', // private, friends, public
        orderHistoryVisibility: 'private',
        searchHistory: true
      }
    };
  },

  /**
   * Update notification preferences
   * @param {string} userId - Firebase user ID
   * @param {Object} updates - Preferences updates
   */
  updatePreferences(userId, updates) {
    const current = this.getPreferences(userId);
    const updated = {
      ...current,
      notifications: {
        ...current.notifications,
        ...updates.notifications
      }
    };
    
    DataManager.set(userId, 'preferences', updated);
    showNotification('Notification preferences updated!', 'success');
  },

  /**
   * Update privacy settings
   * @param {string} userId - Firebase user ID
   * @param {Object} updates - Privacy updates
   */
  updatePrivacy(userId, updates) {
    const current = this.getPreferences(userId);
    const updated = {
      ...current,
      privacy: {
        ...current.privacy,
        ...updates.privacy
      }
    };
    
    DataManager.set(userId, 'preferences', updated);
    showNotification('Privacy settings updated!', 'success');
  },

  /**
   * Unsubscribe from all notifications
   * @param {string} userId - Firebase user ID
   */
  unsubscribeAll(userId) {
    if (!confirm('Are you sure you want to unsubscribe from all notifications?')) {
      return;
    }

    const current = this.getPreferences(userId);
    const updated = {
      ...current,
      notifications: {
        orderConfirmations: false,
        shippingUpdates: false,
        priceDrops: false,
        newArrivals: false,
        promotions: false,
        newsletter: false
      }
    };
    
    DataManager.set(userId, 'preferences', updated);
    showNotification('Unsubscribed from all notifications', 'success');
  },

  /**
   * Subscribe to all notifications
   * @param {string} userId - Firebase user ID
   */
  subscribeAll(userId) {
    const current = this.getPreferences(userId);
    const updated = {
      ...current,
      notifications: {
        orderConfirmations: true,
        shippingUpdates: true,
        priceDrops: true,
        newArrivals: true,
        promotions: true,
        newsletter: true
      }
    };
    
    DataManager.set(userId, 'preferences', updated);
    showNotification('Subscribed to all notifications!', 'success');
  },

  /**
   * Render notification preferences form
   * @param {Object} preferences - Preferences object
   * @returns {string} HTML string
   */
  renderPreferencesForm(preferences) {
    const prefs = preferences || this.getDefaultPreferences();
    
    return `
      <div class="notification-preferences">
        <h3>Email Notifications</h3>
        <p class="preferences-desc">Choose what emails you'd like to receive</p>
        
        <div class="preference-group">
          <label class="preference-item">
            <input type="checkbox" name="orderConfirmations" ${prefs.notifications.orderConfirmations ? 'checked' : ''}>
            <div class="preference-content">
              <strong>Order Confirmations</strong>
              <span>Receive confirmation emails when you place an order</span>
            </div>
          </label>
          
          <label class="preference-item">
            <input type="checkbox" name="shippingUpdates" ${prefs.notifications.shippingUpdates ? 'checked' : ''}>
            <div class="preference-content">
              <strong>Shipping Updates</strong>
              <span>Get notified when your order ships or is delivered</span>
            </div>
          </label>
          
          <label class="preference-item">
            <input type="checkbox" name="priceDrops" ${prefs.notifications.priceDrops ? 'checked' : ''}>
            <div class="preference-content">
              <strong>Price Drop Alerts</strong>
              <span>Be notified when items in your wishlist go on sale</span>
            </div>
          </label>
          
          <label class="preference-item">
            <input type="checkbox" name="newArrivals" ${prefs.notifications.newArrivals ? 'checked' : ''}>
            <div class="preference-content">
              <strong>New Arrivals</strong>
              <span>Discover the latest products added to our store</span>
            </div>
          </label>
          
          <label class="preference-item">
            <input type="checkbox" name="promotions" ${prefs.notifications.promotions ? 'checked' : ''}>
            <div class="preference-content">
              <strong>Promotional Offers</strong>
              <span>Receive exclusive deals and special promotions</span>
            </div>
          </label>
          
          <label class="preference-item">
            <input type="checkbox" name="newsletter" ${prefs.notifications.newsletter ? 'checked' : ''}>
            <div class="preference-content">
              <strong>Newsletter</strong>
              <span>Weekly newsletter with tech news and tips</span>
            </div>
          </label>
        </div>
        
        <div class="preference-actions">
          <button class="btn btn-primary save-notifications-btn">Save Preferences</button>
          <button class="btn btn-link unsubscribe-all-btn">Unsubscribe from All</button>
        </div>
      </div>
    `;
  },

  /**
   * Render privacy settings form
   * @param {Object} preferences - Preferences object
   * @returns {string} HTML string
   */
  renderPrivacyForm(preferences) {
    const prefs = preferences || this.getDefaultPreferences();
    
    return `
      <div class="privacy-settings">
        <h3>Privacy Settings</h3>
        <p class="preferences-desc">Control who can see your information</p>
        
        <div class="preference-group">
          <div class="preference-item">
            <label>Profile Visibility</label>
            <select name="profileVisibility" class="form-select">
              <option value="private" ${prefs.privacy.profileVisibility === 'private' ? 'selected' : ''}>Private - Only you</option>
              <option value="friends" ${prefs.privacy.profileVisibility === 'friends' ? 'selected' : ''}>Friends - People you follow</option>
              <option value="public" ${prefs.privacy.profileVisibility === 'public' ? 'selected' : ''}>Public - Everyone</option>
            </select>
          </div>
          
          <div class="preference-item">
            <label>Order History Visibility</label>
            <select name="orderHistoryVisibility" class="form-select">
              <option value="private" ${prefs.privacy.orderHistoryVisibility === 'private' ? 'selected' : ''}>Private - Only you</option>
              <option value="friends" ${prefs.privacy.orderHistoryVisibility === 'friends' ? 'selected' : ''}>Friends - People you follow</option>
              <option value="public" ${prefs.privacy.orderHistoryVisibility === 'public' ? 'selected' : ''}>Public - Everyone</option>
            </select>
          </div>
          
          <label class="preference-item">
            <input type="checkbox" name="searchHistory" ${prefs.privacy.searchHistory ? 'checked' : ''}>
            <div class="preference-content">
              <strong>Search History</strong>
              <span>Save your search history for better recommendations</span>
            </div>
          </label>
        </div>
        
        <div class="preference-actions">
          <button class="btn btn-primary save-privacy-btn">Save Settings</button>
          <button class="btn btn-link clear-search-history-btn">Clear Search History</button>
        </div>
      </div>
    `;
  }
};

// Expose to global scope
window.Notifications = Notifications;

export default Notifications;
