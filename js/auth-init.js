/**
 * auth-init.js — Global authentication initialization
 * Will's Tech Store — Production-Ready
 * 
 * Included on EVERY page. Handles:
 * - Auth state monitoring and header updates
 * - Firestore login recording
 * - Guest mode initialization
 * - Cart merging on login
 * - Checkout protection
 */

import './auth/auth-service.js';
import AuthUI from './auth/auth-ui.js';
import FirestoreService from './account/firestore-service.js';
import GuestMode from './account/guest-mode.js';

(function() {
  'use strict';

  let _accountMenuUser = null;
  let _accountMenuCloseTimer = null;

  function _getPagePath(pageFileName) {
    const isSubpage = window.location.pathname.includes('/pages/');
    return (isSubpage ? '' : 'pages/') + pageFileName;
  }

  function _getRedirectParam() {
    const redirect = window.location.pathname + window.location.search;
    return `redirect=${encodeURIComponent(redirect)}`;
  }

  function _getAccountMenuElements() {
    const btn = document.getElementById('account-btn');
    if (!btn) return null;

    let wrapper = document.getElementById('account-menu');
    let panel = document.getElementById('account-menu-panel');

    if (!wrapper) {
      wrapper = btn.closest('.account-menu');
    }

    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'account-menu-panel';
      panel.id = 'account-menu-panel';
      panel.setAttribute('role', 'menu');
      panel.setAttribute('aria-label', 'Account menu');
      panel.hidden = true;
      if (wrapper) wrapper.appendChild(panel);
    }

    return { wrapper, btn, panel };
  }

  function _renderAccountMenu(panel, user) {
    const accountHref = _getPagePath('account.html');
    const loginHref = `${_getPagePath('login.html')}?${_getRedirectParam()}`;
    const ordersHref = `${accountHref}?tab=orders`;
    const wishlistHref = `${accountHref}?tab=wishlist`;

    const icons = {
      user: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
      box: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.29 7 12 12 20.71 7"></polyline><line x1="12" y1="22" x2="12" y2="12"></line></svg>`,
      heart: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`,
      logout: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>`
    };

    if (user) {
      panel.innerHTML = `
        <a class="account-menu-primary" role="menuitem" href="${accountHref}">${icons.user}<span>My Account</span></a>
        <a class="account-menu-item" role="menuitem" href="${ordersHref}">${icons.box}<span>Orders</span></a>
        <a class="account-menu-item" role="menuitem" href="${wishlistHref}">${icons.heart}<span>Wishlist</span></a>
        <div class="account-menu-divider" role="separator"></div>
        <button type="button" class="account-menu-item" data-action="signout">${icons.logout}<span>Sign Out</span></button>
      `;
      return;
    }

    panel.innerHTML = `
      <a class="account-menu-primary" role="menuitem" href="${loginHref}"><span>Sign In</span></a>
    `;
  }

  function _setAccountMenuOpen(isOpen, opts = {}) {
    const { returnFocus = false } = opts;
    const els = _getAccountMenuElements();
    if (!els) return;

    const { btn, panel } = els;

    if (_accountMenuCloseTimer) {
      clearTimeout(_accountMenuCloseTimer);
      _accountMenuCloseTimer = null;
    }

    if (isOpen) {
      _renderAccountMenu(panel, _accountMenuUser);
      panel.hidden = false;
      panel.dataset.open = 'false';
      btn.setAttribute('aria-expanded', 'true');
      requestAnimationFrame(() => {
        panel.dataset.open = 'true';
        const focusTarget = panel.querySelector('.account-menu-primary, .account-menu-item, button.account-menu-item');
        if (focusTarget) focusTarget.focus({ preventScroll: true });
      });
      return;
    }

    panel.dataset.open = 'false';
    btn.setAttribute('aria-expanded', 'false');
    _accountMenuCloseTimer = setTimeout(() => {
      panel.hidden = true;
      if (returnFocus) btn.focus({ preventScroll: true });
    }, 150);
  }

  function _initAccountMenu() {
    const els = _getAccountMenuElements();
    if (!els) return;

    const { wrapper, btn, panel } = els;
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', panel.id);

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      
      // If not logged in, redirect to login page instead of showing dropdown
      if (!_accountMenuUser) {
        const loginHref = `${_getPagePath('login.html')}?${_getRedirectParam()}`;
        window.location.href = loginHref;
        return;
      }
      
      const isOpen = !panel.hidden && panel.dataset.open === 'true';
      _setAccountMenuOpen(!isOpen);
    });

    btn.addEventListener('keydown', (e) => {
      const key = e.key;
      if (key === 'Enter' || key === ' ') {
        e.preventDefault();
        
        // If not logged in, redirect to login page instead of showing dropdown
        if (!_accountMenuUser) {
          const loginHref = `${_getPagePath('login.html')}?${_getRedirectParam()}`;
          window.location.href = loginHref;
          return;
        }
        
        const isOpen = !panel.hidden && panel.dataset.open === 'true';
        _setAccountMenuOpen(!isOpen);
      }
      if (key === 'Escape') {
        e.preventDefault();
        _setAccountMenuOpen(false, { returnFocus: true });
      }
    });

    document.addEventListener('pointerdown', (e) => {
      const isOpen = !panel.hidden && panel.dataset.open === 'true';
      if (!isOpen) return;
      if (wrapper && wrapper.contains(e.target)) return;
      _setAccountMenuOpen(false);
    });

    document.addEventListener('keydown', (e) => {
      const isOpen = !panel.hidden && panel.dataset.open === 'true';
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        _setAccountMenuOpen(false, { returnFocus: true });
      }
    });

    panel.addEventListener('click', async (e) => {
      const signoutBtn = e.target.closest('[data-action="signout"]');
      if (!signoutBtn) return;
      e.preventDefault();

      try {
        if (typeof AuthService !== 'undefined') {
          await AuthService.signOut();
        }
        if (typeof showNotification === 'function') {
          showNotification('Signed out successfully.', 'success');
        }
      } catch (error) {
        if (typeof showNotification === 'function') {
          showNotification(error.message || 'Sign out failed.', 'error');
        }
      } finally {
        _setAccountMenuOpen(false, { returnFocus: true });
      }
    });
  }

  /**
   * Initialize global auth state — runs on every page
   */
  function initGlobalAuth() {
    if (typeof AuthService === 'undefined') {
      AuthUI.updateHeaderAuthState(null);
      GuestMode.init();
      return;
    }

    AuthService.onAuthStateChanged(async (user) => {
      // Update header avatar/info
      AuthUI.updateHeaderAuthState(user);
      _accountMenuUser = user;

      if (user) {
        // Set user-specific cart
        if (typeof Cart !== 'undefined') {
          Cart.setUserId(user.uid);
        }

        // Record login to Firestore (non-blocking)
        try {
          await FirestoreService.recordLogin(user.uid, {
            userAgent: navigator.userAgent,
            page: window.location.pathname
          });
        } catch (e) {
          // Silently fail — don't block page load
          console.warn('[Auth] Login recording failed:', e.message);
        }

        // Merge guest cart into user cart
        const guestCart = JSON.parse(sessionStorage.getItem('willstech-guest-cart') || '[]');
        if (guestCart.length > 0 && typeof Cart !== 'undefined') {
          guestCart.forEach(item => {
            const qty = Math.max(1, Number(item.quantity) || 1);
            for (let i = 0; i < qty; i++) Cart.addItem(item);
          });
          sessionStorage.removeItem('willstech-guest-cart');
        }

      } else {
        // Initialize guest mode for non-authenticated users
        GuestMode.init();
      }
    });
  }

  /**
   * Protect checkout — require login for placing orders
   */
  function protectCheckout() {
    const checkoutBtn = document.getElementById('checkout-btn');
    if (!checkoutBtn) return;

    // Clone to remove existing listeners
    const newBtn = checkoutBtn.cloneNode(true);
    checkoutBtn.parentNode.replaceChild(newBtn, checkoutBtn);

    newBtn.addEventListener('click', (e) => {
      const user = typeof AuthService !== 'undefined' ? AuthService.getCurrentUser() : null;

      if (!user) {
        e.preventDefault();
        const redirect = window.location.pathname + window.location.search;
        const isSubpage = window.location.pathname.includes('/pages/');
        const loginPath = isSubpage ? 'login.html' : 'pages/login.html';
        window.location.href = `${loginPath}?redirect=${encodeURIComponent(redirect)}`;
        return;
      }

      // Proceed with checkout via WhatsApp
      if (typeof Cart !== 'undefined' && Cart.items.length === 0) {
        showNotification('Your cart is empty!', 'error');
        return;
      }

      if (typeof Cart !== 'undefined') {
        const total = formatPrice(Cart.getTotal());
        const itemList = Cart.items.map(i => `• ${i.name} x${i.quantity} — ${formatPrice(i.price * i.quantity)}`).join('%0A');
        const msg = `Hi! I'd like to order:%0A${itemList}%0A%0ATotal: ${total}`;
        window.open(`https://wa.me/256751924844?text=${msg}`, '_blank');
      }
    });
  }

  /**
   * Redirect guests who click the account/profile link to the login page.
   * Only redirects if auth is initialized AND user is not logged in.
   * If auth is still initializing, allow navigation (account page will handle auth check).
   */
  function protectAccountLink() {
    let authInitialized = false;

    // Track when auth state is first determined
    if (typeof AuthService !== 'undefined') {
      AuthService.onAuthStateChanged(() => {
        authInitialized = true;
      });
    }

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link) return;

      const href = link.getAttribute('href') || '';
      const isAccountLink = link.id !== 'account-btn' && (href && href.includes('account.html'));
      if (!isAccountLink) return;

      // If auth is not yet initialized, allow navigation to proceed
      // The account page's requireAuth will handle the check
      if (!authInitialized) return;

      const user = typeof AuthService !== 'undefined' ? AuthService.getCurrentUser() : null;
      if (user) return;

      e.preventDefault();
      e.stopPropagation();

      let redirect = window.location.pathname + window.location.search;
      try {
        const targetUrl = new URL(href, window.location.href);
        redirect = targetUrl.pathname + targetUrl.search + targetUrl.hash;
      } catch (_) {}
      const isSubpage = window.location.pathname.includes('/pages/');
      const loginPath = isSubpage ? 'login.html' : 'pages/login.html';
      window.location.href = `${loginPath}?redirect=${encodeURIComponent(redirect)}`;
    });
  }

  /**
   * Initialize wishlist buttons on product cards and detail pages
   */
  function initWishlistButtons() {
    if (typeof AuthService === 'undefined') return;

    // Delegate click for both card buttons and detail page buttons
    document.addEventListener('click', async (e) => {
      const wishlistBtn = e.target.closest('.wishlist-btn, .wishlist-btn-detail');
      if (!wishlistBtn) return;

      e.preventDefault();
      e.stopPropagation();

      const productId = wishlistBtn.dataset.productId;
      if (!productId) return;

      const user = AuthService.getCurrentUser();
      if (!user) {
        GuestMode.requireAuth('wishlist');
        return;
      }

      try {
        const isIn = await FirestoreService.toggleWishlist(user.uid, productId);

        // Update all matching buttons on the page
        document.querySelectorAll(`.wishlist-btn[data-product-id="${productId}"]`).forEach(btn => {
          btn.classList.toggle('active', isIn);
          const icon = btn.querySelector('svg');
          if (icon) {
            icon.setAttribute('fill', isIn ? '#ef4444' : 'none');
            icon.setAttribute('stroke', isIn ? '#ef4444' : 'currentColor');
          }
        });

        // Update detail page button
        const detailBtn = document.querySelector(`.wishlist-btn-detail[data-product-id="${productId}"]`);
        if (detailBtn) {
          detailBtn.classList.toggle('active', isIn);
          const icon = detailBtn.querySelector('svg');
          if (icon) {
            icon.setAttribute('fill', isIn ? '#ef4444' : 'none');
          }
          detailBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="${isIn ? '#ef4444' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            ${isIn ? 'In Wishlist' : 'Add to Wishlist'}
          `;
        }

        showNotification(isIn ? 'Added to wishlist!' : 'Removed from wishlist', 'success');
      } catch (error) {
        showNotification('Failed to update wishlist', 'error');
      }
    });

    // Pre-fill wishlist state on page load for authenticated users
    AuthService.onAuthStateChanged(async (user) => {
      if (!user) return;
      try {
        const wishlist = await FirestoreService.getWishlist(user.uid);
        wishlist.forEach(productId => {
          // Card buttons
          document.querySelectorAll(`.wishlist-btn[data-product-id="${productId}"]`).forEach(btn => {
            btn.classList.add('active');
            const icon = btn.querySelector('svg');
            if (icon) {
              icon.setAttribute('fill', '#ef4444');
              icon.setAttribute('stroke', '#ef4444');
            }
          });
          // Detail page button
          const detailBtn = document.querySelector(`.wishlist-btn-detail[data-product-id="${productId}"]`);
          if (detailBtn) {
            detailBtn.classList.add('active');
            detailBtn.innerHTML = `
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="#ef4444" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              In Wishlist
            `;
          }
        });
      } catch (e) {
        // Silently fail
      }
    });
  }

  /**
   * Initialize on DOM ready
   */
  document.addEventListener('DOMContentLoaded', () => {
    _initAccountMenu();
    initGlobalAuth();
    protectCheckout();
    protectAccountLink();
    initWishlistButtons();
  });

})();
