/**
 * SmartCafe - admin.js
 * Comprehensive admin panel controller for managing dashboard stats, products, orders, customers, and vouchers.
 */

document.addEventListener('DOMContentLoaded', function () {
  checkAdminAuth();
  setupAdminSidebar();

  // Page-specific initializers
  if (document.getElementById('adminDashboardView')) {
    initDashboardPage();
  } else if (document.getElementById('adminProductsView')) {
    initProductsPage();
  } else if (document.getElementById('adminOrdersView')) {
    initOrdersPage();
  } else if (document.getElementById('adminCustomersView')) {
    initCustomersPage();
  } else if (document.getElementById('adminVouchersView')) {
    initVouchersPage();
  }
});

/**
 * Check admin authentication
 */
function checkAdminAuth() {
  const user = checkAuth();
  const adminNameEl = document.getElementById('adminUserName');
  const adminRoleEl = document.getElementById('adminUserRole');

  if (!user || user.role !== 'admin') {
    // If not admin, provide convenient demo banner or redirect
    const warningBanner = document.getElementById('adminAuthWarning');
    if (warningBanner) {
      warningBanner.style.display = 'block';
    } else {
      showToast('Akses dibatasi. Silakan login dengan akun admin.', 'error');
      setTimeout(() => {
        window.location.href = '../login.html';
      }, 1500);
    }
    return false;
  }

  if (adminNameEl) adminNameEl.textContent = user.name || 'Admin';
  if (adminRoleEl) adminRoleEl.textContent = 'Administrator';
  return true;
}

/**
 * Quick switch to demo admin account
 */
function loginAsDemoAdmin() {
  const demoAdmin = {
    id: 'user_admin',
    name: 'Admin SmartCafe',
    email: 'admin@smartcafe.id',
    phone: '081234567890',
    role: 'admin',
    createdAt: '2026-01-01T00:00:00.000Z'
  };
  localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(demoAdmin));
  showToast('Masuk sebagai Admin SmartCafe!', 'success');
  setTimeout(() => {
    window.location.reload();
  }, 500);
}

/**
 * Admin logout
 */
function adminLogout() {
  localStorage.removeItem(STORAGE_KEYS.user);
  showToast('Berhasil keluar dari admin panel.', 'info');
  setTimeout(() => {
    window.location.href = '../index.html';
  }, 800);
}

/**
 * Setup sidebar toggle and responsive menu
 */
function setupAdminSidebar() {
  const toggleBtn = document.getElementById('sidebarToggleBtn');
  const sidebar = document.querySelector('.admin-sidebar');
  const wrapper = document.querySelector('.admin-wrapper');

  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', function () {
      sidebar.classList.toggle('active');
      if (wrapper) wrapper.classList.toggle('sidebar-collapsed');
    });
  }

  // Highlight active link
  const currentPath = window.location.pathname.split('/').pop();
  const navLinks = document.querySelectorAll('.admin-nav-item');
  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href && href.includes(currentPath)) {
      link.classList.add('active');
    }
  });
}

// ============================================================
// 1. DASHBOARD OVERVIEW
// ============================================================

function initDashboardPage() {
  const orders = getOrders();
  const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.users)) || [];
  const products = getProducts();

  const totalOrdersEl = document.getElementById('statTotalOrders');
  const totalRevenueEl = document.getElementById('statTotalRevenue');
  const totalCustomersEl = document.getElementById('statTotalCustomers');
  const pendingOrdersEl = document.getElementById('statPendingOrders');

  // Compute metrics
  const totalOrders = orders.length;
  const totalCustomers = users.filter(u => u.role === 'customer').length;
  const pendingCount = orders.filter(o => o.status === 'Menunggu Konfirmasi' || o.status === 'Sedang Diproses').length;
  const totalRevenue = orders
    .filter(o => o.status !== 'Dibatalkan')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

  if (totalOrdersEl) totalOrdersEl.textContent = totalOrders;
  if (totalRevenueEl) totalRevenueEl.textContent = formatRupiah(totalRevenue);
  if (totalCustomersEl) totalCustomersEl.textContent = totalCustomers;
  if (pendingOrdersEl) pendingOrdersEl.textContent = pendingCount;

  renderDashboardRecentOrders(orders);
}

function renderDashboardRecentOrders(orders) {
  const tbody = document.getElementById('recentOrdersTableBody');
  if (!tbody) return;

  const recent = [...orders]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 6);

  if (recent.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4">Belum ada pesanan masuk.</td></tr>';
    return;
  }

  tbody.innerHTML = recent.map(o => `
    <tr>
      <td><strong>${o.orderId}</strong></td>
      <td>${o.customerName}<br><small class="text-muted">${o.customerPhone}</small></td>
      <td>${o.orderType ? o.orderType.toUpperCase() : 'N/A'}</td>
      <td>${(o.items || []).reduce((s, i) => s + i.quantity, 0)} item</td>
      <td><strong>${formatRupiah(o.total)}</strong></td>
      <td><span class="badge ${getStatusBadgeClass(o.status)}">${o.status}</span></td>
      <td>
        <button class="btn-sm btn-outline" onclick="openAdminOrderDetail('${o.orderId}')">Detail</button>
      </td>
    </tr>
  `).join('');
}

// ============================================================
// 2. PRODUCTS MANAGEMENT
// ============================================================

let currentAdminProductSearch = '';
let currentAdminProductCat = 'all';

function initProductsPage() {
  const searchInput = document.getElementById('adminProductSearch');
  const catFilter = document.getElementById('adminProductCatFilter');
  const addBtn = document.getElementById('btnAddNewProduct');
  const form = document.getElementById('productForm');

  if (searchInput) {
    searchInput.addEventListener('input', function (e) {
      currentAdminProductSearch = e.target.value.trim().toLowerCase();
      renderAdminProductsTable();
    });
  }

  if (catFilter) {
    catFilter.addEventListener('change', function (e) {
      currentAdminProductCat = e.target.value;
      renderAdminProductsTable();
    });
  }

  if (addBtn) {
    addBtn.addEventListener('click', () => openProductModal());
  }

  if (form) {
    form.addEventListener('submit', handleSaveProduct);
  }

  renderAdminProductsTable();
}

function renderAdminProductsTable() {
  const tbody = document.getElementById('adminProductsTableBody');
  if (!tbody) return;

  let products = getProducts();

  if (currentAdminProductCat !== 'all') {
    products = products.filter(p => p.category === currentAdminProductCat);
  }

  if (currentAdminProductSearch) {
    products = products.filter(p =>
      p.name.toLowerCase().includes(currentAdminProductSearch) ||
      p.description.toLowerCase().includes(currentAdminProductSearch)
    );
  }

  if (products.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4">Tidak ada produk ditemukan.</td></tr>';
    return;
  }

  tbody.innerHTML = products.map(p => `
    <tr>
      <td>
        <img src="${p.image}" alt="${p.name}" class="table-thumb">
      </td>
      <td>
        <strong>${p.name}</strong> ${p.popular ? '<span class="badge badge-warning" style="font-size:10px;">★ Populer</span>' : ''}
        <div class="text-muted text-sm">${p.description.substring(0, 50)}...</div>
      </td>
      <td><span class="category-pill">${p.category}</span></td>
      <td><strong>${formatRupiah(p.price)}</strong></td>
      <td>
        <span class="stock-badge ${p.stock <= 5 ? 'stock-low' : 'stock-ok'}">${p.stock}</span>
      </td>
      <td>
        <label class="switch-toggle">
          <input type="checkbox" ${p.available ? 'checked' : ''} onchange="toggleProductStatus(${p.id}, this.checked)">
          <span class="slider-toggle"></span>
        </label>
      </td>
      <td>
        <div class="action-btn-group">
          <button class="btn-icon edit" onclick="openProductModal(${p.id})" title="Edit Menu">✏️</button>
          <button class="btn-icon delete" onclick="deleteProductById(${p.id})" title="Hapus Menu">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function openProductModal(productId = null) {
  const modal = document.getElementById('productModal');
  const title = document.getElementById('productModalTitle');
  const form = document.getElementById('productForm');
  if (!modal || !form) return;

  form.reset();
  document.getElementById('productId').value = '';

  if (productId) {
    const product = getProductById(productId);
    if (!product) return;
    if (title) title.textContent = 'Edit Menu Kopi';
    document.getElementById('productId').value = product.id;
    document.getElementById('productName').value = product.name;
    document.getElementById('productCategory').value = product.category;
    document.getElementById('productPrice').value = product.price;
    document.getElementById('productStock').value = product.stock;
    document.getElementById('productImage').value = product.image;
    document.getElementById('productDescription').value = product.description;
    document.getElementById('productPopular').checked = Boolean(product.popular);
    document.getElementById('productAvailable').checked = Boolean(product.available);
  } else {
    if (title) title.textContent = 'Tambah Menu Kopi Baru';
    document.getElementById('productImage').value = 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?w=400&h=400&fit=crop';
    document.getElementById('productAvailable').checked = true;
  }

  modal.classList.add('active');
}

function handleSaveProduct(e) {
  e.preventDefault();
  const idVal = document.getElementById('productId').value;
  const name = document.getElementById('productName').value.trim();
  const category = document.getElementById('productCategory').value;
  const price = Number(document.getElementById('productPrice').value);
  const stock = Number(document.getElementById('productStock').value);
  const image = document.getElementById('productImage').value.trim();
  const description = document.getElementById('productDescription').value.trim();
  const popular = document.getElementById('productPopular').checked;
  const available = document.getElementById('productAvailable').checked;

  if (!name || isNaN(price) || isNaN(stock)) {
    showToast('Harap lengkapi semua kolom wajib dengan benar.', 'warning');
    return;
  }

  const products = getProducts();

  if (idVal) {
    // Edit existing
    const idx = products.findIndex(p => p.id === Number(idVal));
    if (idx !== -1) {
      products[idx] = {
        ...products[idx],
        name,
        category,
        price,
        stock,
        image: image || products[idx].image,
        description,
        popular,
        available: stock > 0 ? available : false
      };
      showToast('Menu berhasil diperbarui!', 'success');
    }
  } else {
    // Add new
    const newId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
    const newProduct = {
      id: newId,
      name,
      category,
      price,
      stock,
      image: image || 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?w=400&h=400&fit=crop',
      description,
      rating: 5.0,
      stock: stock,
      available: stock > 0 ? available : false,
      popular: popular
    };
    products.push(newProduct);
    showToast('Menu baru berhasil ditambahkan!', 'success');
  }

  localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
  closeModal('productModal');
  renderAdminProductsTable();
}

function deleteProductById(id) {
  const product = getProductById(id);
  if (!product) return;

  if (confirm(`Apakah Anda yakin ingin menghapus "${product.name}"?`)) {
    let products = getProducts();
    products = products.filter(p => p.id !== id);
    localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    showToast(`"${product.name}" berhasil dihapus.`, 'info');
    renderAdminProductsTable();
  }
}

function toggleProductStatus(id, available) {
  const products = getProducts();
  const product = products.find(p => p.id === id);
  if (product) {
    product.available = available;
    localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    showToast(`Status menu "${product.name}" diperbarui.`, 'success');
  }
}

// ============================================================
// 3. ORDERS MANAGEMENT
// ============================================================

let currentAdminOrderStatus = 'all';
let currentAdminOrderSearch = '';

function initOrdersPage() {
  const filterSelect = document.getElementById('adminOrderFilter');
  const searchInput = document.getElementById('adminOrderSearch');

  if (filterSelect) {
    filterSelect.addEventListener('change', function (e) {
      currentAdminOrderStatus = e.target.value;
      renderAdminOrdersTable();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', function (e) {
      currentAdminOrderSearch = e.target.value.trim().toLowerCase();
      renderAdminOrdersTable();
    });
  }

  renderAdminOrdersTable();
}

function renderAdminOrdersTable() {
  const tbody = document.getElementById('adminOrdersTableBody');
  if (!tbody) return;

  let orders = getOrders();

  if (currentAdminOrderStatus !== 'all') {
    orders = orders.filter(o => o.status === currentAdminOrderStatus);
  }

  if (currentAdminOrderSearch) {
    orders = orders.filter(o =>
      o.orderId.toLowerCase().includes(currentAdminOrderSearch) ||
      o.customerName.toLowerCase().includes(currentAdminOrderSearch) ||
      o.customerPhone.includes(currentAdminOrderSearch)
    );
  }

  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4">Tidak ada data pesanan.</td></tr>';
    return;
  }

  const statuses = [
    'Menunggu Konfirmasi',
    'Pesanan Diterima',
    'Sedang Diproses',
    'Siap Diambil',
    'Sedang Diantar',
    'Selesai',
    'Dibatalkan'
  ];

  tbody.innerHTML = orders.map(o => `
    <tr>
      <td>
        <strong>${o.orderId}</strong>
        <div class="text-muted text-sm">${formatDate(o.createdAt)}</div>
      </td>
      <td>
        <strong>${o.customerName}</strong>
        <div class="text-muted text-sm">📱 ${o.customerPhone}</div>
      </td>
      <td>
        <span class="order-type-badge">${o.orderType ? o.orderType.toUpperCase() : 'N/A'}</span>
        ${o.tableNumber ? `<div class="text-sm">Meja: ${o.tableNumber}</div>` : ''}
      </td>
      <td>
        ${(o.items || []).map(i => `<div class="text-sm">${i.quantity}x ${i.name}</div>`).join('')}
      </td>
      <td>
        <strong>${formatRupiah(o.total)}</strong>
        <div class="text-sm text-muted">${o.paymentMethod ? o.paymentMethod.toUpperCase() : 'CASH'}</div>
      </td>
      <td>
        <select class="status-select ${getStatusBadgeClass(o.status)}" onchange="updateAdminOrderStatus('${o.orderId}', this.value)">
          ${statuses.map(st => `
            <option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>
          `).join('')}
        </select>
      </td>
      <td>
        <button class="btn-sm btn-primary" onclick="openAdminOrderDetail('${o.orderId}')">
          Rincian
        </button>
      </td>
    </tr>
  `).join('');
}

function updateAdminOrderStatus(orderId, newStatus) {
  const orders = getOrders();
  const order = orders.find(o => o.orderId === orderId);
  if (!order) return;

  order.status = newStatus;
  localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
  showToast(`Status pesanan ${orderId} diubah menjadi "${newStatus}"`, 'success');
  renderAdminOrdersTable();
}

function openAdminOrderDetail(orderId) {
  const orders = getOrders();
  const order = orders.find(o => o.orderId === orderId);
  if (!order) return;

  const modal = document.getElementById('adminOrderDetailModal');
  const body = document.getElementById('adminOrderDetailContent');
  if (!modal || !body) return;

  body.innerHTML = `
    <div class="admin-receipt-box">
      <div class="receipt-header-admin">
        <h3>Nota Pesanan ${order.orderId}</h3>
        <span class="badge ${getStatusBadgeClass(order.status)}">${order.status}</span>
      </div>
      <hr style="margin: 12px 0;">
      <div class="grid-2col">
        <div>
          <p><strong>Nama:</strong> ${order.customerName}</p>
          <p><strong>WhatsApp:</strong> ${order.customerPhone}</p>
          <p><strong>Metode Pemesanan:</strong> ${order.orderType}</p>
          ${order.tableNumber ? `<p><strong>Nomor Meja:</strong> ${order.tableNumber}</p>` : ''}
          ${order.deliveryAddress ? `<p><strong>Alamat Kirim:</strong> ${order.deliveryAddress}</p>` : ''}
        </div>
        <div>
          <p><strong>Waktu Pesan:</strong> ${formatDate(order.createdAt)}</p>
          <p><strong>Metode Bayar:</strong> ${order.paymentMethod ? order.paymentMethod.toUpperCase() : 'CASH'}</p>
          <p><strong>Status Bayar:</strong> ${order.paymentStatus || 'Lunas'}</p>
          ${order.notes ? `<p><strong>Catatan:</strong> <em>"${order.notes}"</em></p>` : ''}
        </div>
      </div>
      <hr style="margin: 15px 0;">
      <h4>Item Pesanan:</h4>
      <table class="admin-table text-sm" style="margin-top: 8px;">
        <thead>
          <tr>
            <th>Menu</th>
            <th>Harga</th>
            <th>Qty</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${(order.items || []).map(item => `
            <tr>
              <td>${item.name}</td>
              <td>${formatRupiah(item.price)}</td>
              <td>${item.quantity}</td>
              <td>${formatRupiah(item.price * item.quantity)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div style="text-align: right; margin-top: 15px;">
        <p>Subtotal: <strong>${formatRupiah(order.subtotal || 0)}</strong></p>
        <p>Ongkir: <strong>${formatRupiah(order.deliveryFee || 0)}</strong></p>
        ${order.discount ? `<p class="text-success">Diskon: -${formatRupiah(order.discount)}</p>` : ''}
        <h3 class="text-gold" style="margin-top: 6px;">Total: ${formatRupiah(order.total)}</h3>
      </div>
    </div>
  `;

  modal.classList.add('active');
}

// ============================================================
// 4. CUSTOMERS MANAGEMENT
// ============================================================

function initCustomersPage() {
  const searchInput = document.getElementById('adminCustomerSearch');
  if (searchInput) {
    searchInput.addEventListener('input', function (e) {
      renderAdminCustomersTable(e.target.value.trim().toLowerCase());
    });
  }
  renderAdminCustomersTable();
}

function renderAdminCustomersTable(searchQuery = '') {
  const tbody = document.getElementById('adminCustomersTableBody');
  if (!tbody) return;

  const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.users)) || [];
  const orders = getOrders();

  let customers = users.filter(u => u.role === 'customer');

  if (searchQuery) {
    customers = customers.filter(c =>
      c.name.toLowerCase().includes(searchQuery) ||
      c.email.toLowerCase().includes(searchQuery) ||
      (c.phone && c.phone.includes(searchQuery))
    );
  }

  if (customers.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4">Tidak ada data pelanggan.</td></tr>';
    return;
  }

  tbody.innerHTML = customers.map(c => {
    const custOrders = orders.filter(o => o.userId === c.id || (c.phone && o.customerPhone === c.phone));
    const totalSpent = custOrders
      .filter(o => o.status !== 'Dibatalkan')
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

    return `
      <tr>
        <td>
          <div class="customer-avatar-badge">${c.name.charAt(0).toUpperCase()}</div>
        </td>
        <td>
          <strong>${c.name}</strong>
          <div class="text-muted text-sm">Bergabung: ${formatDate(c.createdAt)}</div>
        </td>
        <td>${c.email}</td>
        <td>${c.phone || '-'}</td>
        <td><strong>${custOrders.length} pesanan</strong></td>
        <td><strong class="text-gold">${formatRupiah(totalSpent)}</strong></td>
      </tr>
    `;
  }).join('');
}

// ============================================================
// 5. VOUCHERS MANAGEMENT
// ============================================================

function initVouchersPage() {
  const addBtn = document.getElementById('btnAddNewVoucher');
  const form = document.getElementById('voucherForm');

  if (addBtn) addBtn.addEventListener('click', () => openVoucherModal());
  if (form) form.addEventListener('submit', handleSaveVoucher);

  renderAdminVouchersTable();
}

function renderAdminVouchersTable() {
  const tbody = document.getElementById('adminVouchersTableBody');
  if (!tbody) return;

  const vouchers = getVouchers();

  if (vouchers.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4">Belum ada voucher dibuat.</td></tr>';
    return;
  }

  tbody.innerHTML = vouchers.map(v => `
    <tr>
      <td><strong>${v.code}</strong></td>
      <td>${v.type === 'percent' ? `Diskon ${v.discount}%` : `Potongan ${formatRupiah(v.discount)}`}</td>
      <td>${formatRupiah(v.minOrder)}</td>
      <td>${formatRupiah(v.maxDiscount)}</td>
      <td>${v.expiryDate}</td>
      <td>
        <label class="switch-toggle">
          <input type="checkbox" ${v.active ? 'checked' : ''} onchange="toggleVoucherActiveStatus('${v.code}', this.checked)">
          <span class="slider-toggle"></span>
        </label>
      </td>
      <td>
        <div class="action-btn-group">
          <button class="btn-icon edit" onclick="openVoucherModal('${v.code}')" title="Edit">✏️</button>
          <button class="btn-icon delete" onclick="deleteVoucherCode('${v.code}')" title="Hapus">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function openVoucherModal(voucherCode = null) {
  const modal = document.getElementById('voucherModal');
  const title = document.getElementById('voucherModalTitle');
  const form = document.getElementById('voucherForm');
  if (!modal || !form) return;

  form.reset();
  document.getElementById('voucherOriginalCode').value = '';

  if (voucherCode) {
    const vouchers = getVouchers();
    const v = vouchers.find(item => item.code === voucherCode);
    if (!v) return;

    if (title) title.textContent = 'Edit Voucher';
    document.getElementById('voucherOriginalCode').value = v.code;
    document.getElementById('voucherCode').value = v.code;
    document.getElementById('voucherType').value = v.type;
    document.getElementById('voucherDiscount').value = v.discount;
    document.getElementById('voucherMinOrder').value = v.minOrder;
    document.getElementById('voucherMaxDiscount').value = v.maxDiscount;
    document.getElementById('voucherExpiry').value = v.expiryDate;
    document.getElementById('voucherDescription').value = v.description || '';
    document.getElementById('voucherActive').checked = Boolean(v.active);
  } else {
    if (title) title.textContent = 'Tambah Voucher Baru';
    document.getElementById('voucherActive').checked = true;
    document.getElementById('voucherExpiry').value = '2027-12-31';
  }

  modal.classList.add('active');
}

function handleSaveVoucher(e) {
  e.preventDefault();
  const originalCode = document.getElementById('voucherOriginalCode').value;
  const code = document.getElementById('voucherCode').value.trim().toUpperCase();
  const type = document.getElementById('voucherType').value;
  const discount = Number(document.getElementById('voucherDiscount').value);
  const minOrder = Number(document.getElementById('voucherMinOrder').value);
  const maxDiscount = Number(document.getElementById('voucherMaxDiscount').value);
  const expiryDate = document.getElementById('voucherExpiry').value;
  const description = document.getElementById('voucherDescription').value.trim();
  const active = document.getElementById('voucherActive').checked;

  if (!code || isNaN(discount)) {
    showToast('Lengkapi data voucher dengan benar.', 'warning');
    return;
  }

  const vouchers = getVouchers();

  if (originalCode) {
    const idx = vouchers.findIndex(v => v.code === originalCode);
    if (idx !== -1) {
      vouchers[idx] = { code, type, discount, minOrder, maxDiscount, expiryDate, description, active };
      showToast('Voucher berhasil diperbarui!', 'success');
    }
  } else {
    if (vouchers.some(v => v.code === code)) {
      showToast('Kode voucher ini sudah ada!', 'error');
      return;
    }
    vouchers.push({ code, type, discount, minOrder, maxDiscount, expiryDate, description, active });
    showToast('Voucher baru berhasil dibuat!', 'success');
  }

  localStorage.setItem(STORAGE_KEYS.vouchers, JSON.stringify(vouchers));
  closeModal('voucherModal');
  renderAdminVouchersTable();
}

function deleteVoucherCode(code) {
  if (confirm(`Hapus voucher "${code}"?`)) {
    let vouchers = getVouchers();
    vouchers = vouchers.filter(v => v.code !== code);
    localStorage.setItem(STORAGE_KEYS.vouchers, JSON.stringify(vouchers));
    showToast(`Voucher ${code} dihapus.`, 'info');
    renderAdminVouchersTable();
  }
}

function toggleVoucherActiveStatus(code, active) {
  const vouchers = getVouchers();
  const v = vouchers.find(item => item.code === code);
  if (v) {
    v.active = active;
    localStorage.setItem(STORAGE_KEYS.vouchers, JSON.stringify(vouchers));
    showToast(`Status voucher ${code} diperbarui.`, 'success');
  }
}
