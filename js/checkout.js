/**
 * SmartCafe - checkout.js
 * Handles checkout form interactions, order calculation, delivery selection, payment simulation, and order placement.
 */

let currentOrderType = 'dine-in';
let currentPaymentMethod = 'qris';
let appliedVoucher = null;
const DELIVERY_FEE = 10000;

document.addEventListener('DOMContentLoaded', function () {
  const cart = getCart();
  if (!cart || cart.length === 0) {
    showToast('Keranjang Anda kosong, silakan pilih menu terlebih dahulu.', 'warning');
    setTimeout(() => {
      window.location.href = 'menu.html';
    }, 1200);
    return;
  }

  // Load applied voucher
  try {
    const savedVoucher = sessionStorage.getItem('smartcafe_applied_voucher');
    if (savedVoucher) {
      appliedVoucher = JSON.parse(savedVoucher);
    }
  } catch (e) {
    appliedVoucher = null;
  }

  prefillUserData();
  setupOrderTypeSelectors();
  setupPaymentMethodSelectors();
  renderCheckoutSummary();
  setupCheckoutForm();
});

/**
 * Prefill customer data if user is logged in
 */
function prefillUserData() {
  const user = checkAuth();
  if (!user) return;

  const nameInput = document.getElementById('customerName');
  const phoneInput = document.getElementById('customerPhone');

  if (nameInput && !nameInput.value && user.name) {
    nameInput.value = user.name;
  }
  if (phoneInput && !phoneInput.value && user.phone) {
    phoneInput.value = user.phone;
  }
}

/**
 * Setup order type selector (Dine In / Take Away / Delivery)
 */
function setupOrderTypeSelectors() {
  const radios = document.querySelectorAll('input[name="orderType"]');
  const addressContainer = document.getElementById('deliveryAddressGroup');
  const tableContainer = document.getElementById('tableNumberGroup');

  radios.forEach(radio => {
    radio.addEventListener('change', function () {
      currentOrderType = this.value;

      if (currentOrderType === 'delivery') {
        if (addressContainer) addressContainer.style.display = 'block';
        if (tableContainer) tableContainer.style.display = 'none';
      } else if (currentOrderType === 'dine-in') {
        if (addressContainer) addressContainer.style.display = 'none';
        if (tableContainer) tableContainer.style.display = 'block';
      } else {
        if (addressContainer) addressContainer.style.display = 'none';
        if (tableContainer) tableContainer.style.display = 'none';
      }

      renderCheckoutSummary();
    });
  });
}

/**
 * Setup payment method selector
 */
function setupPaymentMethodSelectors() {
  const radios = document.querySelectorAll('input[name="paymentMethod"]');
  const qrisBox = document.getElementById('qrisPaymentInfo');
  const transferBox = document.getElementById('transferPaymentInfo');
  const cashBox = document.getElementById('cashPaymentInfo');

  radios.forEach(radio => {
    radio.addEventListener('change', function () {
      currentPaymentMethod = this.value;

      if (qrisBox) qrisBox.style.display = currentPaymentMethod === 'qris' ? 'block' : 'none';
      if (transferBox) transferBox.style.display = currentPaymentMethod === 'transfer' ? 'block' : 'none';
      if (cashBox) cashBox.style.display = currentPaymentMethod === 'cash' ? 'block' : 'none';
    });
  });
}

/**
 * Render checkout summary
 */
function renderCheckoutSummary() {
  const cart = getCart();
  const summaryItems = document.getElementById('checkoutItemsList');
  const subtotalEl = document.getElementById('checkoutSubtotal');
  const deliveryEl = document.getElementById('checkoutDeliveryFee');
  const discountRowEl = document.getElementById('checkoutDiscountRow');
  const discountEl = document.getElementById('checkoutDiscount');
  const totalEl = document.getElementById('checkoutTotal');

  const subtotal = getCartTotal();
  const deliveryFee = currentOrderType === 'delivery' ? DELIVERY_FEE : 0;

  let discount = 0;
  if (appliedVoucher) {
    const check = validateVoucher(appliedVoucher.code);
    if (check.valid) {
      discount = check.discountAmount;
    }
  }

  const grandTotal = Math.max(0, subtotal + deliveryFee - discount);

  if (summaryItems) {
    summaryItems.innerHTML = cart.map(item => `
      <div class="checkout-summary-item">
        <div class="item-name-qty">
          <span class="item-qty">${item.quantity}x</span>
          <span class="item-name">${item.name}</span>
        </div>
        <div class="item-subtotal">${formatRupiah(item.price * item.quantity)}</div>
      </div>
    `).join('');
  }

  if (subtotalEl) subtotalEl.textContent = formatRupiah(subtotal);
  if (deliveryEl) {
    deliveryEl.textContent = deliveryFee > 0 ? formatRupiah(deliveryFee) : 'Gratis (Rp 0)';
  }

  if (discountRowEl && discountEl) {
    if (discount > 0) {
      discountRowEl.style.display = 'flex';
      discountEl.textContent = `-${formatRupiah(discount)}`;
    } else {
      discountRowEl.style.display = 'none';
    }
  }

  if (totalEl) totalEl.textContent = formatRupiah(grandTotal);
}

/**
 * Setup checkout form submission
 */
function setupCheckoutForm() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    processOrder();
  });
}

/**
 * Process order placing and validation
 */
function processOrder() {
  const nameInput = document.getElementById('customerName');
  const phoneInput = document.getElementById('customerPhone');
  const addressInput = document.getElementById('deliveryAddress');
  const tableInput = document.getElementById('tableNumber');
  const notesInput = document.getElementById('orderNotes');

  const name = nameInput ? nameInput.value.trim() : '';
  const phone = phoneInput ? phoneInput.value.trim() : '';
  const address = addressInput ? addressInput.value.trim() : '';
  const tableNumber = tableInput ? tableInput.value.trim() : '';
  const notes = notesInput ? notesInput.value.trim() : '';

  // Validations
  if (!name || name.length < 3) {
    showToast('Silakan masukkan nama lengkap (minimal 3 karakter).', 'error');
    if (nameInput) nameInput.focus();
    return;
  }

  const phoneRegex = /^08[0-9]{8,12}$/;
  if (!phone || !phoneRegex.test(phone)) {
    showToast('Nomor WhatsApp harus valid diawali 08 (10-14 digit).', 'error');
    if (phoneInput) phoneInput.focus();
    return;
  }

  if (currentOrderType === 'delivery' && (!address || address.length < 8)) {
    showToast('Silakan masukkan alamat pengiriman lengkap untuk pesanan delivery.', 'error');
    if (addressInput) addressInput.focus();
    return;
  }

  const cart = getCart();
  if (!cart || cart.length === 0) {
    showToast('Keranjang belanja kosong!', 'error');
    return;
  }

  // Stock check & deduction
  const allProducts = getProducts();
  for (let item of cart) {
    const prod = allProducts.find(p => p.id === item.productId);
    if (!prod || prod.stock < item.quantity) {
      showToast(`Stok ${item.name} tidak mencukupi atau telah habis.`, 'error');
      return;
    }
  }

  // Deduct stock in localStorage
  cart.forEach(item => {
    const prod = allProducts.find(p => p.id === item.productId);
    if (prod) {
      prod.stock = Math.max(0, prod.stock - item.quantity);
      if (prod.stock === 0) {
        prod.available = false;
      }
    }
  });
  localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(allProducts));

  // Compute final amounts
  const subtotal = getCartTotal();
  const deliveryFee = currentOrderType === 'delivery' ? DELIVERY_FEE : 0;
  let discount = 0;
  let voucherCode = null;

  if (appliedVoucher) {
    const check = validateVoucher(appliedVoucher.code);
    if (check.valid) {
      discount = check.discountAmount;
      voucherCode = appliedVoucher.code;
    }
  }

  const grandTotal = Math.max(0, subtotal + deliveryFee - discount);
  const currentUser = checkAuth();
  const orderId = generateOrderId();

  const newOrder = {
    orderId: orderId,
    userId: currentUser ? currentUser.id : null,
    customerName: name,
    customerPhone: phone,
    orderType: currentOrderType, // 'dine-in' | 'take-away' | 'delivery'
    deliveryAddress: currentOrderType === 'delivery' ? address : null,
    tableNumber: currentOrderType === 'dine-in' ? tableNumber : null,
    paymentMethod: currentPaymentMethod, // 'cash' | 'transfer' | 'qris'
    paymentStatus: currentPaymentMethod === 'cash' ? 'Belum Bayar' : 'Lunas (Simulasi)',
    notes: notes,
    items: cart,
    subtotal: subtotal,
    deliveryFee: deliveryFee,
    discount: discount,
    voucherCode: voucherCode,
    total: grandTotal,
    status: 'Menunggu Konfirmasi',
    createdAt: new Date().toISOString()
  };

  // Save order
  saveOrder(newOrder);

  // Clear cart and voucher
  clearCart();
  sessionStorage.removeItem('smartcafe_applied_voucher');

  // Display success modal
  showSuccessModal(newOrder);
}

/**
 * Display the order success modal with complete details
 */
function showSuccessModal(order) {
  const modal = document.getElementById('orderSuccessModal');
  const orderIdSpan = document.getElementById('successOrderId');
  const detailsContainer = document.getElementById('successOrderDetails');

  if (orderIdSpan) orderIdSpan.textContent = order.orderId;

  const orderTypeLabels = {
    'dine-in': 'Dine In (Makan di Tempat)' + (order.tableNumber ? ` - Meja ${order.tableNumber}` : ''),
    'take-away': 'Take Away (Bawa Pulang)',
    'delivery': 'Delivery (Diantar ke Alamat)'
  };

  const paymentLabels = {
    'qris': 'QRIS (Simulasi Lunas)',
    'transfer': 'Transfer Bank BCA (Simulasi)',
    'cash': 'Cash / Tunai di Tempat'
  };

  if (detailsContainer) {
    detailsContainer.innerHTML = `
      <div class="success-info-grid">
        <div class="info-row">
          <span>Pemesan:</span>
          <strong>${order.customerName} (${order.customerPhone})</strong>
        </div>
        <div class="info-row">
          <span>Metode Pemesanan:</span>
          <strong>${orderTypeLabels[order.orderType] || order.orderType}</strong>
        </div>
        ${order.deliveryAddress ? `
          <div class="info-row">
            <span>Alamat Kirim:</span>
            <span>${order.deliveryAddress}</span>
          </div>
        ` : ''}
        <div class="info-row">
          <span>Metode Pembayaran:</span>
          <strong>${paymentLabels[order.paymentMethod] || order.paymentMethod}</strong>
        </div>
        <div class="info-row">
          <span>Jumlah Item:</span>
          <strong>${order.items.reduce((s, i) => s + i.quantity, 0)} item</strong>
        </div>
        <div class="info-row highlight">
          <span>Total Pembayaran:</span>
          <strong class="text-gold">${formatRupiah(order.total)}</strong>
        </div>
        <div class="info-row">
          <span>Status Pesanan:</span>
          <span class="badge badge-warning">${order.status}</span>
        </div>
      </div>
    `;
  }

  if (modal) {
    modal.classList.add('active');
  }
}
