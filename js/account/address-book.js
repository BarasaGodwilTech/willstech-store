/**
 * address-book.js — Address management
 * Will's Tech Store Account Management System
 */

const AddressBook = {
  /**
   * Get all addresses for user
   * @param {string} userId - Firebase user ID
   * @returns {Array} Addresses array
   */
  getAll(userId) {
    return DataManager.get(userId, 'addresses', []);
  },

  /**
   * Get default address
   * @param {string} userId - Firebase user ID
   * @param {string} type - 'shipping' or 'billing'
   * @returns {Object|null} Default address
   */
  getDefault(userId, type = 'shipping') {
    const addresses = this.getAll(userId);
    return addresses.find(addr => addr.isDefault && addr.type === type) || addresses[0] || null;
  },

  /**
   * Add new address
   * @param {string} userId - Firebase user ID
   * @param {Object} addressData - Address data
   * @returns {Object} Created address with ID
   */
  add(userId, addressData) {
    const addresses = this.getAll(userId);
    
    const newAddress = {
      id: this.generateId(),
      ...addressData,
      isDefault: addresses.length === 0 ? true : addressData.isDefault || false,
      createdAt: new Date().toISOString()
    };

    // If this is set as default, unset other defaults of same type
    if (newAddress.isDefault) {
      addresses.forEach(addr => {
        if (addr.type === newAddress.type) {
          addr.isDefault = false;
        }
      });
    }

    addresses.push(newAddress);
    DataManager.set(userId, 'addresses', addresses);
    
    showNotification('Address added successfully!', 'success');
    return newAddress;
  },

  /**
   * Update address
   * @param {string} userId - Firebase user ID
   * @param {string} addressId - Address ID
   * @param {Object} updates - Updates to apply
   * @returns {boolean} Success status
   */
  update(userId, addressId, updates) {
    const success = DataManager.updateIn(userId, 'addresses', addressId, updates);
    
    if (success) {
      showNotification('Address updated!', 'success');
    }
    
    return success;
  },

  /**
   * Delete address
   * @param {string} userId - Firebase user ID
   * @param {string} addressId - Address ID
   * @returns {boolean} Success status
   */
  delete(userId, addressId) {
    const addresses = this.getAll(userId);
    const address = addresses.find(a => a.id === addressId);
    
    if (!address) return false;

    // If deleting default, set another as default
    if (address.isDefault) {
      const sameTypeAddresses = addresses.filter(a => a.type === address.type && a.id !== addressId);
      if (sameTypeAddresses.length > 0) {
        sameTypeAddresses[0].isDefault = true;
      }
    }

    const success = DataManager.removeFrom(userId, 'addresses', addressId);
    
    if (success) {
      showNotification('Address deleted', 'success');
    }
    
    return success;
  },

  /**
   * Set as default address
   * @param {string} userId - Firebase user ID
   * @param {string} addressId - Address ID
   * @param {string} type - 'shipping' or 'billing'
   */
  setDefault(userId, addressId, type) {
    const addresses = this.getAll(userId);
    
    addresses.forEach(addr => {
      if (addr.type === type) {
        addr.isDefault = addr.id === addressId;
      }
    });
    
    DataManager.set(userId, 'addresses', addresses);
    showNotification('Default address updated!', 'success');
  },

  /**
   * Validate address data
   * @param {Object} address - Address data
   * @returns {Object} { valid, errors }
   */
  validate(address) {
    const errors = [];
    
    if (!address.name || address.name.trim().length < 2) {
      errors.push('Full name is required (at least 2 characters)');
    }
    
    if (!address.phone || !/^[\d\s\-\+\(\)]{10,}$/.test(address.phone)) {
      errors.push('Valid phone number is required');
    }
    
    if (!address.street || address.street.trim().length < 5) {
      errors.push('Street address is required');
    }
    
    if (!address.city || address.city.trim().length < 2) {
      errors.push('City is required');
    }
    
    if (!address.country || address.country.trim().length < 2) {
      errors.push('Country is required');
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  },

  /**
   * Format address for display
   * @param {Object} address - Address object
   * @returns {string} Formatted address
   */
  format(address) {
    const parts = [
      address.name,
      address.street,
      address.city,
      address.state,
      address.postalCode,
      address.country,
      address.phone ? `Phone: ${address.phone}` : ''
    ].filter(Boolean);
    
    return parts.join(', ');
  },

  /**
   * Generate unique ID
   * @returns {string}
   */
  generateId() {
    return `addr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  },

  /**
   * Render address card HTML
   * @param {Object} address - Address object
   * @returns {string} HTML string
   */
  renderCard(address) {
    const defaultBadge = address.isDefault ? '<span class="address-badge address-default">Default</span>' : '';
    const typeBadge = `<span class="address-badge address-type">${address.type}</span>`;
    
    return `
      <div class="address-card" data-address-id="${address.id}">
        <div class="address-card-header">
          <strong>${this.escapeHtml(address.name)}</strong>
          <div class="address-badges">
            ${defaultBadge}
            ${typeBadge}
          </div>
        </div>
        <div class="address-card-body">
          <p>${this.escapeHtml(address.street)}</p>
          <p>${this.escapeHtml(address.city)}${address.state ? ', ' + this.escapeHtml(address.state) : ''} ${this.escapeHtml(address.postalCode || '')}</p>
          <p>${this.escapeHtml(address.country)}</p>
          ${address.phone ? `<p class="address-phone">📱 ${this.escapeHtml(address.phone)}</p>` : ''}
        </div>
        <div class="address-card-actions">
          <button class="btn btn-sm btn-secondary edit-address-btn" data-id="${address.id}">Edit</button>
          <button class="btn btn-sm btn-danger delete-address-btn" data-id="${address.id}">Delete</button>
          ${!address.isDefault ? `<button class="btn btn-sm btn-link set-default-btn" data-id="${address.id}" data-type="${address.type}">Set as Default</button>` : ''}
        </div>
      </div>
    `;
  },

  /**
   * Escape HTML for security
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
  }
};

// Expose to global scope
window.AddressBook = AddressBook;

export default AddressBook;
