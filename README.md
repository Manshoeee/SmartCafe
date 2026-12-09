# SmartCafe · Dark Espresso Bar

A menu-first, no-database coffee ordering application designed with a high-contrast editorial espresso-bar aesthetic.

## Features

- **Menu-First First View**: Immediate coffee menu and ordering slip on initial render.
- **No-Database Architecture**: Local state management via `localStorage` with versioned fallback data.
- **Progressive Ordering Flow**:
  - Unpaid order creation
  - Instant online simulation (QRIS canvas & bank transfer details) or cash payment
  - Real-time stock restoration on cancellation
- **Device-Bound Order Ledger**: Accessible from any device without requiring user authentication.
- **Complete Back-of-House Panel**:
  - Live dashboard stats & order feed
  - Interactive product catalog & stock controls
  - Order status pipeline with payment tracking
  - Voucher management & customer directory
- **Editorial Dark System**:
  - Local Newsreader typography
  - High-contrast warm monochrome palette
  - Zero generic UI placeholders or structural clutter

## Project Structure

```
.
├── index.html            # Main menu-first ordering interface
├── cart.html             # Extended cart inspector & voucher apply
├── checkout.html         # Contact, fulfillment, & simulated payment
├── orders.html           # Ledger of created orders & inline receipts
├── promo.html            # Active vouchers catalogue
├── about.html            # Brand story & atmosphere
├── contact.html          # Inquiries & location
├── login.html            # Optional customer/admin auth
├── register.html         # Optional customer registration
├── profile.html          # Profile settings & saved details
├── credits.html          # Asset licenses & font attributions
├── css/
│   ├── app.css           # Customer design system & page layouts
│   └── admin.css         # Back-of-house dark ledger stylesheet
├── js/
│   ├── main.js           # Core data, storage, & state APIs
│   ├── layout.js         # Shared customer header, drawer, & footer
│   ├── order-ui.js       # Order slip & product option sheet
│   ├── menu.js           # Menu chapters & active stage image
│   ├── cart.js           # Editable cart view logic
│   ├── checkout.js       # Payment generation & order submission
│   ├── orders.js         # Local order history & receipt view
│   ├── promo.js          # Live voucher code manager
│   ├── contact.js        # Contact form validation & feedback
│   ├── profile.js        # User account management
│   ├── auth.js           # Authentication handler
│   ├── admin-layout.js   # Admin shell injector
│   └── admin.js          # Admin dashboard & management controller
└── admin/                # Back-of-house admin views
    ├── dashboard.html
    ├── products.html
    ├── orders.html
    ├── customers.html
    └── vouchers.html
```

## Getting Started

Open `index.html` in any modern web browser. No compilation, local server, or database connection is required.
