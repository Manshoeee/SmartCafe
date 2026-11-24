/**
 * SmartCafe - orders.js
 * Handles customer order history, order status tracking, modal details, and user profile management.
 */

let currentStatusFilter = 'all';
let currentSearchOrder = '';

document.addEventListener('DOMContentLoaded', function () {
  setupProfileTabs();
  setupOrderFilters();
  renderOrdersList();
  renderProfileData();
  renderFavoriteProducts();
  setupProfileForms();
});

/**
 * Setup profile tabs navigation (Profile, Orders, Favorites, Settings)
 */
function setupProfileTabs() {
  const tabLinks = document.querySelectorAll('.profile-tab-btn');
  const tabContents = document.querySelectorAll('.tab-content-panel');

  if (!tabLinks.length) return;

  // Check URL hash (e.g. #orders, #favorites)
  const hash = window.location.hash.replace('#', '');
  if (hash) {
    const targetBtn = document.querySelector(`.profile-tab-btn[data-tab="${hash}"]`);
    if (targetBtn) {
      tabLinks.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      targetBtn.classList.add('active');
      const targetPanel = document.getElementById(`tab-${hash}`);
      if (targetPanel) targetPanel.classList.add('active');
    }
  }

  tabLinks.forEach(btn => {
    btn.addEventListener('click', function () {
      const tabId = this.getAttribute('data-tab');
      tabLinks.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      this.classList.add('active');
      const panel = document.getElementById(`tab-${tabId}`);
      if (panel) panel.classList.add('active');

      window.location.hash = tabId;

      if (tabId === 'orders') renderOrdersList();
      if (tabId === 'favorites') renderFavoriteProducts();
      if (tabId === 'profile') renderProfileData();
    });
  });
}

/**
 * Setup order filters and search on orders.html or orders tab
 */
function setupOrderFilters() {
  const filterSelect = document.getElementById('orderStatusFilter');
  const searchInput = document.getElementById('orderSearchInput');

  if (filterSelect) {
    filterSelect.addEventListener('change', function () {
      currentStatusFilter = this.value;
      renderOrdersList();
    });
  }

  if (searchInput) {
    let debounce;
    searchInput.addEventListener('input', function () {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        currentSearchOrder = this.value.trim().toLowerCase();
        renderOrdersList();
      }, 250);
    });
  }
}

/**
 * Return badge CSS class based on order status
 */
function getStatusBadgeClass(status) {
  switch (status) {
    case 'Menunggu Konfirmasi': return 'badge-warning';
    case 'Pesanan Diterima': return 'badge-info';
    case 'Sedang Diproses': return 'badge-primary';
    case 'Siap Diambil': return 'badge-success';
    case 'Sedang Diantar': return 'badge-info';
    case 'Selesai': return 'badge-success';
    case 'Dibatalkan': return 'badge-danger';
    default: return 'badge-default';
  }
}

/**
 * Render customer orders list
 */
function renderOrdersList() {
  const container = document.getElementById('ordersListContainer');
  const emptyState = document.getElementById('emptyOrdersState');
  if (!container) return;

  const user = checkAuth();
  let orders = getOrders();

  // If customer is logged in, filter orders by user ID or phone
  if (user && user.role !== 'admin') {
    orders = orders.filter(o => o.userId === user.id || (user.phone && o.customerPhone === user.phone));
  }

  // Filter by status
  if (currentStatusFilter && currentStatusFilter !== 'all') {
    orders = orders.filter(o => o.status === currentStatusFilter);
  }

  // Filter by search order ID or customer name
  if (currentSearchOrder) {
    orders = orders.filter(o =>
      o.orderId.toLowerCase().includes(currentSearchOrder) ||
      (o.customerName && o.customerName.toLowerCase().includes(currentSearchOrder))
    );
  }

  // Sort newest first
  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (orders.length === 0) {
    container.innerHTML = '';
    if (emptyState) emptyState.style.display = 'block';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';

  const orderTypeLabels = {
    'dine-in': 'Dine In',
    'take-away': 'Take Away',
    'delivery': 'Delivery'
  };

  container.innerHTML = orders.map(order => {
    const badgeClass = getStatusBadgeClass(order.status);
    const canCancel = order.status === 'Menunggu Konfirmasi';
    const totalItems = order.items ? order.items.reduce((s, i) => s + i.quantity, 0) : 0;

    return `
      <div class="order-card" data-order-id="${order.orderId}">
        <div class="order-card-header">
          <div class="order-id-group">
            <span class="order-icon">🧾</span>
            <div>
              <h4 class="order-id">${order.orderId}</h4>
              <span class="order-date text-muted">${formatDate(order.createdAt)}</span>
            </div>
          </div>
          <span class="badge ${badgeClass}">${order.status}</span>
        </div>

        <div class="order-card-body">
          <div class="order-info-tags">
            <span class="info-tag">📍 ${orderTypeLabels[order.orderType] || order.orderType}</span>
            <span class="info-tag">💳 ${order.paymentMethod ? order.paymentMethod.toUpperCase() : 'CASH'}</span>
            <span class="info-tag">📦 ${totalItems} item</span>
          </div>

          <div class="order-items-preview">
            ${(order.items || []).slice(0, 2).map(item => `
              <div class="order-preview-row">
                <span>${item.quantity}x ${item.name}</span>
                <span>${formatRupiah(item.price * item.quantity)}</span>
              </div>
            `).join('')}
            ${order.items && order.items.length > 2 ? `
              <div class="text-muted text-sm">+ ${order.items.length - 2} menu lainnya</div>
            ` : ''}
          </div>
        </div>

        <div class="order-card-footer">
          <div class="order-total-group">
            <span class="total-label">Total Pembayaran:</span>
            <span class="total-value text-gold">${formatRupiah(order.total)}</span>
          </div>
          <div class="order-action-buttons">
            ${canCancel ? `
              <button class="btn-outline-danger btn-sm" onclick="cancelCustomerOrder('${order.orderId}')">
                Batalkan
              </button>
            ` : ''}
            <button class="btn-primary btn-sm" onclick="viewCustomerOrderDetail('${order.orderId}')">
              Lihat Rincian
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

/**
 * Cancel customer order if still 'Menunggu Konfirmasi'
 */
function cancelCustomerOrder(orderId) {
  if (!confirm(`Apakah Anda yakin ingin membatalkan pesanan ${orderId}?`)) return;

  const orders = getOrders();
  const order = orders.find(o => o.orderId === orderId);
  if (!order) {
    showToast('Pesanan tidak ditemukan.', 'error');
    return;
  }

  if (order.status !== 'Menunggu Konfirmasi') {
    showToast('Pesanan tidak dapat dibatalkan karena sudah diproses barista.', 'warning');
    return;
  }

  // Restore product stock
  const products = getProducts();
  if (order.items) {
    order.items.forEach(item => {
      const prod = products.find(p => p.id === item.productId);
      if (prod) {
        prod.stock += item.quantity;
        prod.available = true;
      }
    });
    localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
  }

  order.status = 'Dibatalkan';
  localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));

  showToast(`Pesanan ${orderId} berhasil dibatalkan.`, 'info');
  renderOrdersList();
}

/**
 * View complete order details in modal
 */
function viewCustomerOrderDetail(orderId) {
  const orders = getOrders();
  const order = orders.find(o => o.orderId === orderId);
  if (!order) {
    showToast('Detail pesanan tidak ditemukan.', 'error');
    return;
  }

  const modal = document.getElementById('orderDetailModal');
  const content = document.getElementById('orderDetailModalContent');
  if (!modal || !content) return;

  const badgeClass = getStatusBadgeClass(order.status);
  const orderTypeLabels = {
    'dine-in': 'Dine In (Makan di Tempat)' + (order.tableNumber ? ` - Meja ${order.tableNumber}` : ''),
    'take-away': 'Take Away (Bawa Pulang)',
    'delivery': 'Delivery (Diantar ke Alamat)'
  };

  const statusSteps = [
    'Menunggu Konfirmasi',
    'Pesanan Diterima',
    'Sedang Diproses',
    order.orderType === 'delivery' ? 'Sedang Diantar' : 'Siap Diambil',
    'Selesai'
  ];

  let currentStepIdx = statusSteps.indexOf(order.status);
  if (order.status === 'Dibatalkan') {
    currentStepIdx = -1;
  }

  content.innerHTML = `
    <div class="modal-receipt-header">
      <div class="receipt-title">
        <h3>Nota Pemesanan</h3>
        <span class="badge ${badgeClass}">${order.status}</span>
      </div>
      <p class="receipt-id">No. Pesanan: <strong>${order.orderId}</strong></p>
      <p class="receipt-time text-muted">Dipesan pada: ${formatDate(order.createdAt)}</p>
    </div>

    <!-- Order Timeline (if not cancelled) -->
    ${order.status !== 'Dibatalkan' ? `
      <div class="order-timeline">
        ${statusSteps.map((step, idx) => {
          const isDone = idx <= currentStepIdx;
          const isCurrent = idx === currentStepIdx;
          return `
            <div class="timeline-step ${isDone ? 'completed' : ''} ${isCurrent ? 'active' : ''}">
              <div class="step-circle">${isDone ? '✓' : idx + 1}</div>
              <div class="step-label">${step}</div>
            </div>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="alert alert-danger" style="margin: 15px 0;">
        ⚠️ Pesanan ini telah <strong>Dibatalkan</strong>.
      </div>
    `}

    <div class="receipt-section">
      <h4>Informasi Pemesan</h4>
      <div class="receipt-info-grid">
        <div><strong>Nama:</strong> ${order.customerName}</div>
        <div><strong>Telepon:</strong> ${order.customerPhone}</div>
        <div><strong>Metode:</strong> ${orderTypeLabels[order.orderType] || order.orderType}</div>
        <div><strong>Pembayaran:</strong> ${order.paymentMethod ? order.paymentMethod.toUpperCase() : 'CASH'} (${order.paymentStatus || 'Status N/A'})</div>
        ${order.deliveryAddress ? `<div style="grid-column: 1 / -1;"><strong>Alamat Pengiriman:</strong> ${order.deliveryAddress}</div>` : ''}
        ${order.notes ? `<div style="grid-column: 1 / -1;"><strong>Catatan:</strong> <em>"${order.notes}"</em></div>` : ''}
      </div>
    </div>

    <div class="receipt-section">
      <h4>Rincian Menu</h4>
      <div class="receipt-items-table">
        ${(order.items || []).map(item => `
          <div class="receipt-item-row">
            <div class="item-title-qty">
              <strong>${item.name}</strong>
              <span class="text-muted">(${item.quantity} x ${formatRupiah(item.price)})</span>
            </div>
            <div class="item-total-price">
              ${formatRupiah(item.price * item.quantity)}
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="receipt-totals-section">
      <div class="receipt-calc-row">
        <span>Subtotal:</span>
        <strong>${formatRupiah(order.subtotal || getCartTotal())}</strong>
      </div>
      <div class="receipt-calc-row">
        <span>Biaya Pengiriman:</span>
        <span>${order.deliveryFee > 0 ? formatRupiah(order.deliveryFee) : 'Rp 0'}</span>
      </div>
      ${order.discount > 0 ? `
        <div class="receipt-calc-row text-success">
          <span>Diskon Voucher (${order.voucherCode || 'PROMO'}):</span>
          <span>-${formatRupiah(order.discount)}</span>
        </div>
      ` : ''}
      <div class="receipt-calc-row grand-total">
        <span>Total Pembayaran:</span>
        <strong class="text-gold">${formatRupiah(order.total)}</strong>
      </div>
    </div>
  `;

  modal.classList.add('active');
}

/**
 * Render user profile data into inputs and overview card
 */
function renderProfileData() {
  const user = checkAuth();
  const userNameDisplay = document.getElementById('profileDisplayName');
  const userEmailDisplay = document.getElementById('profileDisplayEmail');
  const userPhoneDisplay = document.getElementById('profileDisplayPhone');
  const userJoinedDisplay = document.getElementById('profileDisplayJoined');
  const userAvatarDisplay = document.getElementById('profileAvatarLetter');

  const inputName = document.getElementById('editProfileName');
  const inputEmail = document.getElementById('editProfileEmail');
  const inputPhone = document.getElementById('editProfilePhone');

  if (!user) {
    if (userNameDisplay) userNameDisplay.textContent = 'Tamu (Belum Login)';
    return;
  }

  if (userNameDisplay) userNameDisplay.textContent = user.name;
  if (userEmailDisplay) userEmailDisplay.textContent = user.email;
  if (userPhoneDisplay) userPhoneDisplay.textContent = user.phone || '-';
  if (userJoinedDisplay) userJoinedDisplay.textContent = formatDate(user.createdAt || new Date());
  if (userAvatarDisplay) userAvatarDisplay.textContent = user.name.charAt(0).toUpperCase();

  if (inputName) inputName.value = user.name || '';
  if (inputEmail) inputEmail.value = user.email || '';
  if (inputPhone) inputPhone.value = user.phone || '';
}

/**
 * Render favorite products on profile tab
 */
function renderFavoriteProducts() {
  const container = document.getElementById('favoriteProductsGrid');
  const emptyState = document.getElementById('emptyFavoritesState');
  if (!container) return;

  const favIds = getFavorites();
  const allProducts = getProducts();
  const favorites = allProducts.filter(p => favIds.includes(p.id));

  if (favorites.length === 0) {
    container.innerHTML = '';
    if (emptyState) emptyState.style.display = 'block';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';

  container.innerHTML = favorites.map(product => `
    <div class="product-card" data-id="${product.id}">
      <div class="product-image">
        <img src="${product.image}" alt="${product.name}">
        <button class="favorite-btn active" onclick="removeFavoriteFromProfile(${product.id})" title="Hapus dari Favorit">
          ❤️
        </button>
      </div>
      <div class="product-info">
        <h4 class="product-title">${product.name}</h4>
        <p class="product-desc">${product.description}</p>
        <div class="product-footer">
          <span class="product-price">${formatRupiah(product.price)}</span>
          <button class="btn-primary btn-sm" onclick="addToCart(${product.id}, 1)">+ Keranjang</button>
        </div>
      </div>
    </div>
  `).join('');
}

function removeFavoriteFromProfile(productId) {
  toggleFavorite(productId);
  showToast('Dihapus dari daftar favorit.', 'info');
  renderFavoriteProducts();
}

/**
 * Setup profile update form and password change form
 */
function setupProfileForms() {
  const profileForm = document.getElementById('editProfileForm');
  const passwordForm = document.getElementById('changePasswordForm');

  if (profileForm) {
    profileForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const user = checkAuth();
      if (!user) {
        showToast('Silakan login terlebih dahulu.', 'warning');
        return;
      }

      const name = document.getElementById('editProfileName').value.trim();
      const phone = document.getElementById('editProfilePhone').value.trim();

      if (!name || name.length < 3) {
        showToast('Nama minimal 3 karakter.', 'warning');
        return;
      }

      // Update in users list
      const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.users)) || [];
      const idx = users.findIndex(u => u.id === user.id);
      if (idx !== -1) {
        users[idx].name = name;
        users[idx].phone = phone;
        localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
      }

      // Update session user
      user.name = name;
      user.phone = phone;
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));

      updateNavAuth();
      renderProfileData();
      showToast('Profil berhasil diperbarui!', 'success');
    });
  }

  if (passwordForm) {
    passwordForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const user = checkAuth();
      if (!user) {
        showToast('Silakan login terlebih dahulu.', 'warning');
        return;
      }

      const oldPass = document.getElementById('oldPassword').value;
      const newPass = document.getElementById('newPassword').value;
      const confirmPass = document.getElementById('confirmNewPassword').value;

      const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.users)) || [];
      const dbUser = users.find(u => u.id === user.id);

      if (!dbUser || dbUser.password !== oldPass) {
        showToast('Password lama Anda salah!', 'error');
        return;
      }

      if (newPass.length < 6) {
        showToast('Password baru minimal 6 karakter.', 'warning');
        return;
      }

      if (newPass !== confirmPass) {
        showToast('Konfirmasi password baru tidak cocok.', 'error');
        return;
      }

      dbUser.password = newPass;
      localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));

      passwordForm.reset();
      showToast('Password berhasil diubah!', 'success');
    });
  }
}
