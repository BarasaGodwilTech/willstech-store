/**
 * payment-methods.js — Payment method management
 * Will's Tech Store Account Management System
 * 
 * Note: This is for display/reference only. Actual payments are processed via WhatsApp.
 */

const PaymentMethods = {
  /**
   * Get all payment methods
   * @param {string} userId - Firebase user ID
   * @returns {Array} Payment methods array
   */
  getAll(userId) {
    return DataManager.get(userId, 'paymentMethods', []);
  },

  /**
   * Get default payment method
   * @param {string} userId - Firebase user ID
   * @returns {Object|null}
   */
  getDefault(userId) {
    const methods = this.getAll(userId);
    return methods.find(m => m.isDefault) || methods[0] || null;
  },

  /**
   * Add payment method
   * @param {string} userId - Firebase user ID
   * @param {Object} methodData - Payment method data
   * @returns {Object} Created payment method
   */
  add(userId, methodData) {
    const methods = this.getAll(userId);
    
    // Validate
    const validation = this.validate(methodData);
    if (!validation.valid) {
      showNotification(validation.errors[0], 'error');
      return null;
    }

    const newMethod = {
      id: this.generateId(),
      ...methodData,
      isDefault: methods.length === 0 ? true : methodData.isDefault || false,
      createdAt: new Date().toISOString()
    };

    // Mask sensitive data
    if (newMethod.cardNumber) {
      newMethod.last4 = newMethod.cardNumber.slice(-4);
      delete newMethod.cardNumber;
    }

    // If setting as default, unset others
    if (newMethod.isDefault) {
      methods.forEach(m => m.isDefault = false);
    }

    methods.push(newMethod);
    DataManager.set(userId, 'paymentMethods', methods);
    
    showNotification('Payment method added!', 'success');
    return newMethod;
  },

  /**
   * Update payment method
   * @param {string} userId - Firebase user ID
   * @param {string} methodId - Method ID
   * @param {Object} updates - Updates
   */
  update(userId, methodId, updates) {
    const success = DataManager.updateIn(userId, 'paymentMethods', methodId, updates);
    
    if (success) {
      showNotification('Payment method updated!', 'success');
    }
    
    return success;
  },

  /**
   * Delete payment method
   * @param {string} userId - Firebase user ID
   * @param {string} methodId - Method ID
   */
  delete(userId, methodId) {
    if (!confirm('Are you sure you want to remove this payment method?')) {
      return false;
    }

    const methods = this.getAll(userId);
    const method = methods.find(m => m.id === methodId);
    
    if (!method) return false;

    // If deleting default, set another as default
    if (method.isDefault) {
      const others = methods.filter(m => m.id !== methodId);
      if (others.length > 0) {
        others[0].isDefault = true;
      }
    }

    const success = DataManager.removeFrom(userId, 'paymentMethods', methodId);
    
    if (success) {
      showNotification('Payment method removed', 'success');
    }
    
    return success;
  },

  /**
   * Set as default
   * @param {string} userId - Firebase user ID
   * @param {string} methodId - Method ID
   */
  setDefault(userId, methodId) {
    const methods = this.getAll(userId);
    
    methods.forEach(m => {
      m.isDefault = m.id === methodId;
    });
    
    DataManager.set(userId, 'paymentMethods', methods);
    showNotification('Default payment method updated!', 'success');
  },

  /**
   * Validate payment method data
   * @param {Object} method - Payment method data
   * @returns {Object} { valid, errors }
   */
  validate(method) {
    const errors = [];
    
    if (!method.type) {
      errors.push('Payment method type is required');
    }

    if (method.type === 'card') {
      if (!method.cardNumber || !/^\d{16}$/.test(method.cardNumber.replace(/\s/g, ''))) {
        errors.push('Valid card number is required (16 digits)');
      }
      if (!method.expiry || !/^(0[1-9]|1[0-2])\/\d{2}$/.test(method.expiry)) {
        errors.push('Valid expiry date is required (MM/YY)');
      }
      if (!method.cvv || !/^\d{3,4}$/.test(method.cvv)) {
        errors.push('Valid CVV is required');
      }
    }

    if (method.type === 'momo' || method.type === 'airtel') {
      if (!method.phoneNumber || !/^[\d\s\-\+\(\)]{10,}$/.test(method.phoneNumber)) {
        errors.push('Valid phone number is required');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  },

  /**
   * Get payment method type display info
   * @param {string} type - Method type
   * @returns {Object} { label, icon, color }
   */
  getTypeInfo(type) {
    const types = {
      card: { label: 'Credit/Debit Card', icon: '💳', color: '#3b82f6' },
      momo: { label: 'MTN Mobile Money', icon: '📱', color: '#ffcc00' },
      airtel: { label: 'Airtel Money', icon: '📲', color: '#ef4444' },
      bank: { label: 'Bank Transfer', icon: '🏦', color: '#10b981' }
    };
    
    return types[type] || { label: type, icon: '💰', color: '#6b7280' };
  },

  /**
   * Render payment method card
   * @param {Object} method - Payment method object
   * @returns {string} HTML string
   */
  renderCard(method) {
    const typeInfo = this.getTypeInfo(method.type);
    const defaultBadge = method.isDefault ? '<span class="payment-badge payment-default">Default</span>' : '';
    
    let displayInfo = '';
    if (method.type === 'card') {
      displayInfo = `
        <div class="payment-card-info">
          <div class="card-number">•••• •••• •••• ${method.last4 || '****'}</div>
          <div class="card-expiry">Expires ${method.expiry || 'MM/YY'}</div>
        </div>
      `;
    } else if (method.type === 'momo' || method.type === 'airtel') {
      displayInfo = `
        <div class="payment-mobile-info">
          <div class="phone-number">${this.escapeHtml(method.phoneNumber || '*** *** ****')}</div>
          <div class="provider">${method.provider || typeInfo.label}</div>
        </div>
      `;
    }
    
    return `
      <div class="payment-card" data-method-id="${method.id}" style="border-left: 4px solid ${typeInfo.color};">
        <div class="payment-card-header">
          <div class="payment-type">
            <span class="payment-icon">${typeInfo.icon}</span>
            <strong>${typeInfo.label}</strong>
          </div>
          ${defaultBadge}
        </div>
        
        <div class="payment-card-body">
          ${displayInfo}
          ${method.label ? `<div class="payment-label">${this.escapeHtml(method.label)}</div>` : ''}
        </div>
        
        <div class="payment-card-actions">
          ${!method.isDefault ? `<button class="btn btn-sm btn-link set-default-payment-btn" data-id="${method.id}">Set as Default</button>` : ''}
          <button class="btn btn-sm btn-danger delete-payment-btn" data-id="${method.id}">Remove</button>
        </div>
      </div>
    `;
  },

  /**
   * Generate unique ID
   * @returns {string}
   */
  generateId() {
    return `pm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  },

  /**
   * Escape HTML
   * @param {string} text - Text to escape
   * @returns {string}
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
  }
};

// Expose to global scope
window.PaymentMethods = PaymentMethods;

export default PaymentMethods;
