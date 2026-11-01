# QuickPOS - Simple POS Management System

A simple, fast, and responsive Point of Sale (POS) Management System built with **Vue 3**, **TypeScript**, and **Vite**, ready for local testing and **Docker / DevOps** container deployment.

---

## 🚀 Features

- **🛒 Cashier / POS Register**:
  - Live product search by name or SKU
  - Filter by category (Beverages, Food, Snacks, Desserts)
  - Interactive product catalog cards with stock indicators
  - Dynamic order cart with quantity adjustments (+ / -) and removals
  - Quick discounts (0%, 5%, 10%, 15%)
  - Automatic calculation of Subtotal, Discount, Tax (10%), and Total
  - Multiple payment methods: **Cash**, **Card**, and **QR Code**
  - Cash quick-pay shortcuts ($10, $20, $50, $100, Exact) and automatic change calculation
- **🧾 Thermal Receipt & Printing**:
  - Real-time receipt generation upon checkout
  - Itemized breakdown, payment method, amount paid, and change due
  - Built-in `Print Receipt` functionality (print or save as PDF)
- **📦 Inventory & Product Management**:
  - Overview KPI metrics: Total Products, Units in Stock, Low Stock, and Out of Stock
  - Add new products with custom emoji icons, categories, prices, and stock
  - Edit existing products and adjust inventory levels inline
  - Delete products with automatic safety checks
- **📊 Sales History & Reports**:
  - Real-time analytics: Total Revenue, Completed Orders, Items Sold, Average Order Value
  - Transaction history table with searchable order IDs and items
  - Re-open and print past customer receipts at any time
- **💾 Local Storage Persistence & Reset**:
  - Automatically saves inventory changes and transactions in your browser
  - Single-click **🔄 Reset Data** button in the navbar to restore clean demo data

---

## 🛠️ Testing Locally (Development Mode)

1. Make sure dependencies are installed:
   ```bash
   npm install
   ```

2. Start the Vite dev server:
   ```bash
   npm run dev
   ```

3. Open your browser at the displayed URL:
   ```
   http://localhost:5173/
   ```

---

## 🐳 Docker Deployment & Testing

This project includes a multi-stage production `Dockerfile` (Node 22 builder + Nginx Alpine runtime) for DevOps testing.

### Option 1: Using Docker CLI
1. **Build the Docker Image**:
   ```bash
   docker build -t pos-mgs .
   ```

2. **Run the Container**:
   ```bash
   docker run -d -p 8080:80 --name pos-container pos-mgs
   ```

3. **Access the application**:
   Open [http://localhost:8080](http://localhost:8080) in your browser.

4. **Stop the Container**:
   ```bash
   docker stop pos-container
   docker rm pos-container
   ```

### Option 2: Using Docker Compose
1. **Start the service**:
   ```bash
   docker compose up --build -d
   ```

2. **Access the application**:
   Open [http://localhost:8080](http://localhost:8080)

3. **Stop the service**:
   ```bash
   docker compose down
   ```
