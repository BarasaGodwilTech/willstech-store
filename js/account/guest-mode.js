/**
 * guest-mode.js — Guest user experience management
 * Will's Tech Store Account Management System
 * 
 * Handles what guests can/cannot do and prompts for authentication
 * when accessing protected features.
 */

const GuestMode = {
  /**
   * Check if user is authenticated
   * @returns {boolean}
   */
  isAuthenticated() {
    return typeof AuthService !== 'undefined' && AuthService.getCurrentUser() !== null;
  },

  /**
   * Require authentication - show modal or redirect
   * @param {string} feature - Feature name trying to access
   * @param {string} redirectUrl - URL to redirect after login
   * @returns {boolean} Whether user is authenticated
   */
  requireAuth(feature = 'this feature', redirectUrl = null) {
    if (this.isAuthenticated()) {
      return true;
    }

    const currentPath = window.location.pathname + window.location.search;
    const redirect = redirectUrl || currentPath;
    
    // Show authentication prompt modal
    this.showAuthPrompt(feature, redirect);
    return false;
  },

  /**
   * Show authentication prompt modal
   * @param {string} feature - Feature name
   * @param {string} redirectUrl - Redirect after login
   */
  showAuthPrompt(feature, redirectUrl) {
    // Remove existing modal if any
    const existing = document.getElementById('auth-prompt-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'auth-prompt-modal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-container">
        <button class="modal-close" aria-label="Close">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
        <div class="modal-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <h2 class="modal-title">Sign In Required</h2>
        <p class="modal-message">Please sign in or create an account to access <strong>${feature}</strong>.</p>
        <div class="modal-actions">
          <a href="pages/login.html?redirect=${encodeURIComponent(redirectUrl)}" class="btn btn-primary btn-lg">Sign In</a>
          <a href="pages/register.html?redirect=${encodeURIComponent(redirectUrl)}" class="btn btn-secondary btn-lg">Create Account</a>
        </div>
        <p class="modal-footer">
          <a href="${redirectUrl}">Continue browsing</a>
        </p>
      </div>
    `;

    document.body.appendChild(modal);

    // Animate in
    setTimeout(() => modal.classList.add('active'), 10);

    // Close handlers
    const closeBtn = modal.querySelector('.modal-close');
    const closeHandler = () => {
      modal.classList.remove('active');
      setTimeout(() => modal.remove(), 300);
    };

    closeBtn.addEventListener('click', closeHandler);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeHandler();
    });

    // ESC key
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        closeHandler();
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);
  },

  /**
   * Add item to guest cart (session storage)
   * @param {Object} product - Product to add
   * @param {number} quantity - Quantity
   */
  addToGuestCart(product, quantity = 1) {
    try {
      const cart = JSON.parse(sessionStorage.getItem('willstech-guest-cart') || '[]');
      const existing = cart.find(item => item.id === product.id);
      
      if (existing) {
        existing.quantity += quantity;
      } else {
        cart.push({
          ...product,
          quantity: quantity
        });
      }
      
      sessionStorage.setItem('willstech-guest-cart', JSON.stringify(cart));
      this.updateGuestCartBadge();
      
      showNotification('Added to cart! Sign in to save items for later.', 'success');
    } catch (error) {
      console.error('[GuestMode] Cart add error:', error);
      showNotification('Failed to add to cart', 'error');
    }
  },

  /**
   * Update guest cart badge
   */
  updateGuestCartBadge() {
    const badge = document.getElementById('cart-badge');
    if (!badge) return;
    
    const cart = JSON.parse(sessionStorage.getItem('willstech-guest-cart') || '[]');
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    badge.textContent = count;
    badge.setAttribute('aria-label', `${count} items in cart`);
  },

  /**
   * Get guest cart
   * @returns {Array} Cart items
   */
  getGuestCart() {
    return JSON.parse(sessionStorage.getItem('willstech-guest-cart') || '[]');
  },

  /**
   * Clear guest cart
   */
  clearGuestCart() {
    sessionStorage.removeItem('willstech-guest-cart');
    this.updateGuestCartBadge();
  },

  /**
   * Show "Sign in for better experience" banner
   */
  showSignInBanner() {
    if (this.isAuthenticated()) return;
    
    // Check if banner was dismissed
    if (sessionStorage.getItem('willstech-banner-dismissed') === 'true') return;
    
    const banner = document.createElement('div');
    banner.id = 'guest-signin-banner';
    banner.className = 'guest-banner';
    banner.innerHTML = `
      <div class="container">
        <div class="guest-banner-content">
          <div class="guest-banner-text">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <span>
              <strong>Sign in for a better experience!</strong>
              Track orders, save your wishlist, and get personalized recommendations.
            </span>
          </div>
          <div class="guest-banner-actions">
            <a href="pages/login.html" class="btn btn-sm btn-primary">Sign In</a>
            <button class="guest-banner-close" aria-label="Dismiss banner">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `;

    // Insert after header
    const header = document.querySelector('.header');
    if (header) {
      header.parentNode.insertBefore(banner, header.nextSibling);
    }

    // Close handler
    const closeBtn = banner.querySelector('.guest-banner-close');
    closeBtn.addEventListener('click', () => {
      banner.style.display = 'none';
      sessionStorage.setItem('willstech-banner-dismissed', 'true');
    });
  },

  /**
   * Protect checkout flow
   */
  protectCheckout() {
    const checkoutBtn = document.getElementById('checkout-btn');
    if (!checkoutBtn) return;

    checkoutBtn.addEventListener('click', (e) => {
      if (!this.isAuthenticated()) {
        e.preventDefault();
        this.requireAuth('checkout', 'pages/cart.html');
      }
    });
  },

  /**
   * Protect wishlist actions
   */
  protectWishlist() {
    // This will be called when user tries to add to wishlist
    // The actual protection happens in product.js or wishlist-manager.js
  },

  /**
   * Initialize guest mode protections
   */
  init() {
    // Show banner on homepage
    if (window.location.pathname === '/' || window.location.pathname.includes('index.html')) {
      this.showSignInBanner();
    }

    // Update cart badge if guest
    if (!this.isAuthenticated()) {
      this.updateGuestCartBadge();
    }

    // Protect checkout
    this.protectCheckout();
  }
};

// Expose to global scope
window.GuestMode = GuestMode;

export default GuestMode;
