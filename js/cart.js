/**
 * SmartCafe - cart.js
 * Handles shopping cart rendering, quantity adjustments, voucher code application, and summary calculation.
 */

let appliedVoucherData = null;

document.addEventListener('DOMContentLoaded', function () {
  // Check if a voucher was previously stored in sessionStorage
  try {
    const savedVoucher = sessionStorage.getItem('smartcafe_applied_voucher');
    if (savedVoucher) {
      appliedVoucherData = JSON.parse(savedVoucher);
    }
  } catch (e) {
    appliedVoucherData = null;
  }

  renderCart();
  setupCartEvents();
});

/**
 * Setup event listeners for voucher and checkout buttons
 */
function setupCartEvents() {
  const applyBtn = document.getElementById('applyVoucherBtn');
  const voucherInput = document.getElementById('voucherInput');
  const checkoutBtn = document.getElementById('checkoutBtn');

  if (applyBtn && voucherInput) {
    applyBtn.addEventListener('click', function () {
      applyVoucherCode(voucherInput.value);
    });

    voucherInput.addEventListener('keypress', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyVoucherCode(voucherInput.value);
      }
    });
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', function (e) {
      const cart = getCart();
      if (!cart || cart.length === 0) {
        e.preventDefault();
        showToast('Keranjang Anda masih kosong!', 'warning');
        return;
      }
      window.location.href = 'checkout.html';
    });
  }
}

/**
 * Render all items in the cart
 */
function renderCart() {
  const cart = getCart();
  const itemsContainer = document.getElementById('cartItems');
  const emptyContainer = document.getElementById('emptyCart');
  const cartContent = document.getElementById('cartContent');

  if (!cart || cart.length === 0) {
    if (emptyContainer) emptyContainer.style.display = 'block';
    if (cartContent) cartContent.style.display = 'none';
    appliedVoucherData = null;
    sessionStorage.removeItem('smartcafe_applied_voucher');
    updateSummary();
    return;
  }

  if (emptyContainer) emptyContainer.style.display = 'none';
  if (cartContent) cartContent.style.display = 'grid';

  if (itemsContainer) {
    itemsContainer.innerHTML = cart.map(item => {
      const product = getProductById(item.productId);
      const stock = product ? product.stock : 99;
      const subtotal = item.price * item.quantity;

      return `
        <div class="cart-item" data-id="${item.productId}">
          <div class="cart-item-image">
            <img src="${item.image}" alt="${item.name}">
          </div>
          <div class="cart-item-details">
            <h4 class="cart-item-title">${item.name}</h4>
            <div class="cart-item-price">${formatRupiah(item.price)}</div>
            <div class="cart-item-stock text-muted">Stok: ${stock}</div>
          </div>
          <div class="cart-item-qty">
            <button class="qty-btn" onclick="handleDecreaseQty(${item.productId})" title="Kurangi">−</button>
            <span class="qty-count">${item.quantity}</span>
            <button class="qty-btn" onclick="handleIncreaseQty(${item.productId}, ${stock})" title="Tambah">+</button>
          </div>
          <div class="cart-item-subtotal">
            <span class="subtotal-label">Subtotal:</span>
            <span class="subtotal-amount">${formatRupiah(subtotal)}</span>
          </div>
          <div class="cart-item-actions">
            <button class="btn-remove" onclick="handleRemoveItem(${item.productId})" title="Hapus menu ini">
              🗑️
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  updateSummary();
}

/**
 * Handle increase item quantity
 */
function handleIncreaseQty(productId, maxStock) {
  const cart = getCart();
  const item = cart.find(i => i.productId === productId);
  if (!item) return;

  if (item.quantity >= maxStock) {
    showToast(`Batas stok tercapai (maksimal ${maxStock})`, 'warning');
    return;
  }

  updateCartItemQuantity(productId, item.quantity + 1);
  renderCart();
}

/**
 * Handle decrease item quantity
 */
function handleDecreaseQty(productId) {
  const cart = getCart();
  const item = cart.find(i => i.productId === productId);
  if (!item) return;

  if (item.quantity <= 1) {
    handleRemoveItem(productId);
  } else {
    updateCartItemQuantity(productId, item.quantity - 1);
    renderCart();
  }
}

/**
 * Handle remove item with confirmation
 */
function handleRemoveItem(productId) {
  const product = getProductById(productId);
  const name = product ? product.name : 'item';
  if (confirm(`Hapus "${name}" dari keranjang?`)) {
    removeFromCart(productId);
    showToast(`"${name}" dihapus dari keranjang`, 'info');
    renderCart();
  }
}

/**
 * Apply voucher code
 */
function applyVoucherCode(code) {
  if (!code || !code.trim()) {
    showToast('Silakan masukkan kode voucher.', 'warning');
    return;
  }

  const result = validateVoucher(code.trim());
  if (result.valid) {
    appliedVoucherData = {
      code: result.voucher.code,
      discountAmount: result.discountAmount,
      type: result.voucher.type,
      discount: result.voucher.discount
    };
    sessionStorage.setItem('smartcafe_applied_voucher', JSON.stringify(appliedVoucherData));
    showToast(result.message, 'success');
  } else {
    appliedVoucherData = null;
    sessionStorage.removeItem('smartcafe_applied_voucher');
    showToast(result.message, 'error');
  }

  updateSummary();
}

/**
 * Remove applied voucher
 */
function removeVoucher() {
  appliedVoucherData = null;
  sessionStorage.removeItem('smartcafe_applied_voucher');
  const voucherInput = document.getElementById('voucherInput');
  if (voucherInput) voucherInput.value = '';
  showToast('Voucher dihapus.', 'info');
  updateSummary();
}

/**
 * Update summary numbers (Subtotal, Discount, Total)
 */
function updateSummary() {
  const subtotal = getCartTotal();
  let discount = 0;

  if (appliedVoucherData) {
    // Re-verify against current subtotal
    const check = validateVoucher(appliedVoucherData.code);
    if (check.valid) {
      discount = check.discountAmount;
      appliedVoucherData.discountAmount = discount;
      sessionStorage.setItem('smartcafe_applied_voucher', JSON.stringify(appliedVoucherData));
    } else {
      appliedVoucherData = null;
      sessionStorage.removeItem('smartcafe_applied_voucher');
      showToast('Voucher tidak lagi memenuhi syarat belanja.', 'warning');
    }
  }

  const grandTotal = Math.max(0, subtotal - discount);

  // Update elements
  const subtotalEl = document.getElementById('cartSubtotal');
  const discountRowEl = document.getElementById('discountRow');
  const discountEl = document.getElementById('cartDiscount');
  const totalEl = document.getElementById('cartTotal');
  const voucherStatusEl = document.getElementById('voucherStatus');

  if (subtotalEl) subtotalEl.textContent = formatRupiah(subtotal);
  if (totalEl) totalEl.textContent = formatRupiah(grandTotal);

  if (discountRowEl && discountEl) {
    if (discount > 0) {
      discountRowEl.style.display = 'flex';
      discountEl.textContent = `-${formatRupiah(discount)}`;
    } else {
      discountRowEl.style.display = 'none';
    }
  }

  if (voucherStatusEl) {
    if (appliedVoucherData && discount > 0) {
      voucherStatusEl.innerHTML = `
        <div class="applied-voucher-badge">
          <span>🎟️ <strong>${appliedVoucherData.code}</strong> (Hemat ${formatRupiah(discount)})</span>
          <button type="button" class="btn-remove-voucher" onclick="removeVoucher()" title="Hapus voucher">×</button>
        </div>
      `;
      voucherStatusEl.style.display = 'block';
    } else {
      voucherStatusEl.innerHTML = '';
      voucherStatusEl.style.display = 'none';
    }
  }
}
