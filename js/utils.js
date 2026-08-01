/**
 * utils.js — Shared utility functions for Will's Tech Store
 * Used across all pages/modules.
 */

// ─────────────────────────────────────────────
// Currency Formatter
// ─────────────────────────────────────────────

/**
 * Format a number as UGX currency with comma separators.
 * @param {number|string} amount
 * @returns {string} e.g. "UGX 1,200,000"
 */
function formatPrice(amount) {
  const num = Number(amount);
  if (isNaN(num)) return 'UGX 0';
  return 'UGX ' + num.toLocaleString('en-UG', { maximumFractionDigits: 0 });
}

// ─────────────────────────────────────────────
// DOM Helper
// ─────────────────────────────────────────────

/**
 * Create a DOM element with optional class and innerHTML.
 * @param {string} tag       HTML tag name
 * @param {string} [className]  CSS class(es)
 * @param {string} [innerHTML]  Inner HTML string
 * @returns {HTMLElement}
 */
function createElement(tag, className, innerHTML) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (innerHTML !== undefined) el.innerHTML = innerHTML;
  return el;
}

// ─────────────────────────────────────────────
// Debounce
// ─────────────────────────────────────────────

/**
 * Debounce a function — delays execution until after `delay` ms have elapsed
 * since the last call.
 * @param {Function} fn
 * @param {number} delay  milliseconds
 * @returns {Function}
 */
function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

// ─────────────────────────────────────────────
// Lazy Image Loading
// ─────────────────────────────────────────────

/**
 * Initialise IntersectionObserver-based lazy loading.
 * Images must have a `data-src` attribute; their `src` will be swapped when
 * they enter the viewport.
 */
function lazyLoadImages() {
  const images = document.querySelectorAll('img[data-src]');
  if (!images.length) return;

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.removeAttribute('data-src');
          obs.unobserve(img);
        }
      });
    }, { rootMargin: '100px' });

    images.forEach(img => observer.observe(img));
  } else {
    // Fallback: load all immediately
    images.forEach(img => {
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    });
  }
}

// ─────────────────────────────────────────────
// Toast Notification
// ─────────────────────────────────────────────

/**
 * Show a small toast notification in the bottom-right corner.
 * @param {string} message    Text to display
 * @param {'success'|'error'|'info'} [type='info']
 */
function showNotification(message, type = 'info') {
  // Colour map
  const colours = {
    success: '#22c55e',
    error: '#ef4444',
    info: '#3b82f6'
  };

  // Icon map
  const icons = {
    success: '✓',
    error: '✕',
    info: 'ℹ'
  };

  const toast = createElement('div', 'wt-toast');
  toast.setAttribute('role', 'alert');
  toast.innerHTML = `
    <span class="wt-toast-icon">${icons[type] || icons.info}</span>
    <span class="wt-toast-msg">${message}</span>
  `;

  // Inline styles so the toast works without extra CSS files
  Object.assign(toast.style, {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    zIndex: '99999',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    background: colours[type] || colours.info,
    color: '#fff',
    padding: '12px 18px',
    borderRadius: '8px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
    fontSize: '14px',
    fontWeight: '500',
    maxWidth: '320px',
    opacity: '0',
    transform: 'translateY(16px)',
    transition: 'opacity 0.3s ease, transform 0.3s ease',
    cursor: 'pointer'
  });

  document.body.appendChild(toast);

  // Animate in
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });
  });

  // Dismiss on click
  toast.addEventListener('click', () => dismissToast(toast));

  // Auto-dismiss after 3 s
  const timer = setTimeout(() => dismissToast(toast), 3000);

  function dismissToast(el) {
    clearTimeout(timer);
    el.style.opacity = '0';
    el.style.transform = 'translateY(16px)';
    setTimeout(() => el.remove(), 350);
  }
}

// ─────────────────────────────────────────────
// Expose to global scope
// ─────────────────────────────────────────────
window.formatPrice       = formatPrice;
window.createElement     = createElement;
window.debounce          = debounce;
window.lazyLoadImages    = lazyLoadImages;
window.showNotification  = showNotification;
