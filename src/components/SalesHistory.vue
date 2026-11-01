<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePos } from '../composables/usePos'
import type { Order } from '../types/pos'

const { orders, selectedReceipt } = usePos()

const paymentFilter = ref('All')
const searchQuery = ref('')

const totalRevenue = computed(() => {
  return orders.value.reduce((sum, ord) => sum + ord.total, 0)
})

const totalOrders = computed(() => orders.value.length)

const totalItemsSold = computed(() => {
  return orders.value.reduce((sum, ord) => {
    return sum + ord.items.reduce((itemSum, item) => itemSum + item.quantity, 0)
  }, 0)
})

const avgOrderValue = computed(() => {
  if (totalOrders.value === 0) return 0
  return totalRevenue.value / totalOrders.value
})

const filteredOrders = computed(() => {
  return orders.value.filter((ord) => {
    const matchPay = paymentFilter.value === 'All' || ord.paymentMethod === paymentFilter.value
    const matchSearch =
      ord.orderNumber.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      ord.items.some((i) => i.name.toLowerCase().includes(searchQuery.value.toLowerCase()))
    return matchPay && matchSearch
  })
})

function formatCurrency(val: number): string {
  return '$' + val.toFixed(2)
}

function formatDate(isoStr: string): string {
  try {
    const d = new Date(isoStr)
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return isoStr
  }
}

function viewReceipt(ord: Order) {
  selectedReceipt.value = ord
}
</script>

<template>
  <div class="sales-history">
    <!-- Summary KPI cards -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-icon green">💰</div>
        <div class="kpi-info">
          <span class="kpi-label">Total Revenue</span>
          <span class="kpi-value text-green">{{ formatCurrency(totalRevenue) }}</span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon blue">🧾</div>
        <div class="kpi-info">
          <span class="kpi-label">Completed Orders</span>
          <span class="kpi-value">{{ totalOrders }}</span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon purple">🛍️</div>
        <div class="kpi-info">
          <span class="kpi-label">Total Items Sold</span>
          <span class="kpi-value">{{ totalItemsSold }}</span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-icon amber">📈</div>
        <div class="kpi-info">
          <span class="kpi-label">Avg. Order Value</span>
          <span class="kpi-value">{{ formatCurrency(avgOrderValue) }}</span>
        </div>
      </div>
    </div>

    <!-- Toolbar Filters -->
    <div class="sales-toolbar">
      <div class="search-input-wrap">
        <span class="search-icon">🔍</span>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search by Order # or item name..."
        />
      </div>

      <div class="filter-group">
        <label>Payment Method:</label>
        <select v-model="paymentFilter" class="pay-select">
          <option value="All">All Methods</option>
          <option value="cash">Cash Only</option>
          <option value="card">Card Only</option>
          <option value="qr">QR Code Only</option>
        </select>
      </div>
    </div>

    <!-- Orders Table -->
    <div class="table-container">
      <table class="orders-table">
        <thead>
          <tr>
            <th>Order Number</th>
            <th>Date & Time</th>
            <th>Items Purchased</th>
            <th>Payment</th>
            <th>Subtotal</th>
            <th>Total Paid</th>
            <th class="text-right">Receipt</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="ord in filteredOrders" :key="ord.id">
            <td>
              <strong class="ord-num">#{{ ord.orderNumber }}</strong>
            </td>
            <td class="date-cell">{{ formatDate(ord.createdAt) }}</td>
            <td>
              <div class="items-summary" :title="ord.items.map((i) => `${i.name} (x${i.quantity})`).join(', ')">
                <span class="items-badge">{{ ord.items.reduce((s, i) => s + i.quantity, 0) }} items</span>
                <span class="items-preview">
                  {{ ord.items.map((i) => `${i.name} (x${i.quantity})`).join(', ') }}
                </span>
              </div>
            </td>
            <td>
              <span class="pay-pill" :class="ord.paymentMethod">
                {{ ord.paymentMethod === 'cash' ? '💵 Cash' : ord.paymentMethod === 'card' ? '💳 Card' : '📱 QR' }}
              </span>
            </td>
            <td>{{ formatCurrency(ord.subtotal) }}</td>
            <td>
              <strong class="order-total-price">{{ formatCurrency(ord.total) }}</strong>
            </td>
            <td class="text-right">
              <button class="view-receipt-btn" @click="viewReceipt(ord)">
                📄 View
              </button>
            </td>
          </tr>

          <tr v-if="filteredOrders.length === 0">
            <td colspan="7" class="empty-state">
              <div class="empty-box">
                <span class="empty-icon">📂</span>
                <p>No orders found.</p>
                <small>Go to the Register tab and complete a sale to see transaction history here.</small>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.sales-history {
  padding: 1.5rem;
  max-width: 1200px;
  margin: 0 auto;
}

/* KPI */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.kpi-card {
  background: #ffffff;
  border-radius: 12px;
  padding: 1rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.kpi-icon {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
}

.kpi-icon.green {
  background: #f0fdf4;
}
.kpi-icon.blue {
  background: #eff6ff;
}
.kpi-icon.purple {
  background: #faf5ff;
}
.kpi-icon.amber {
  background: #fffbeb;
}

.kpi-info {
  display: flex;
  flex-direction: column;
}

.kpi-label {
  font-size: 0.8rem;
  color: #64748b;
  font-weight: 500;
}

.kpi-value {
  font-size: 1.4rem;
  font-weight: 700;
  color: #0f172a;
}

.text-green {
  color: #16a34a;
}

/* Toolbar */
.sales-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}

.search-input-wrap {
  display: flex;
  align-items: center;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
  flex: 1;
  max-width: 380px;
}

.search-input-wrap input {
  border: none;
  outline: none;
  margin-left: 0.5rem;
  width: 100%;
  font-size: 0.9rem;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  color: #475569;
}

.pay-select {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  outline: none;
  cursor: pointer;
}

/* Table */
.table-container {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.orders-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.9rem;
}

.orders-table th {
  background: #f8fafc;
  padding: 0.85rem 1rem;
  font-weight: 600;
  color: #475569;
  border-bottom: 1px solid #e2e8f0;
}

.orders-table td {
  padding: 0.85rem 1rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
}

.ord-num {
  color: #0f172a;
  font-family: monospace;
}

.date-cell {
  font-size: 0.8rem;
  color: #64748b;
}

.items-summary {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  max-width: 280px;
}

.items-badge {
  background: #f1f5f9;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  white-space: nowrap;
}

.items-preview {
  font-size: 0.8rem;
  color: #475569;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pay-pill {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.2rem 0.5rem;
  border-radius: 6px;
}

.pay-pill.cash {
  background: #ecfdf5;
  color: #047857;
}

.pay-pill.card {
  background: #eff6ff;
  color: #1d4ed8;
}

.pay-pill.qr {
  background: #faf5ff;
  color: #7e22ce;
}

.order-total-price {
  color: #16a34a;
  font-size: 0.95rem;
}

.text-right {
  text-align: right;
}

.view-receipt-btn {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  padding: 0.35rem 0.7rem;
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  color: #334155;
  cursor: pointer;
  transition: all 0.2s;
}

.view-receipt-btn:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
}

.empty-box {
  padding: 3rem 1rem;
  text-align: center;
  color: #64748b;
}

.empty-icon {
  font-size: 2.5rem;
  display: block;
  margin-bottom: 0.5rem;
}
</style>

