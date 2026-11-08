<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePos } from '../composables/usePos'
import type { Order } from '../types/pos'

const { orders, selectedReceipt, showDualCurrency, exchangeRate, formatUSD, formatKHR, showToast } = usePos()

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
      (ord.customerName && ord.customerName.toLowerCase().includes(searchQuery.value.toLowerCase())) ||
      ord.items.some((i) => i.name.toLowerCase().includes(searchQuery.value.toLowerCase()))
    return matchPay && matchSearch
  })
})

function formatDate(isoStr: string): string {
  try {
    const d = new Date(isoStr)
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    }) + ' • ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return isoStr
  }
}

function viewReceipt(ord: Order) {
  selectedReceipt.value = ord
}

function exportToCSV() {
  if (orders.value.length === 0) {
    showToast('No Data', 'No orders recorded to export.', 'warning')
    return
  }

  const headers = ['Order Number', 'Date', 'Type', 'Customer', 'Items Count', 'Payment Method', 'Subtotal (USD)', 'Tax (USD)', 'Total (USD)', 'Total (KHR)']
  const rows = orders.value.map((o) => [
    o.orderNumber,
    new Date(o.createdAt).toLocaleString(),
    o.orderType,
    o.customerName || 'Walk-in',
    o.items.reduce((s, i) => s + i.quantity, 0),
    o.paymentMethod.toUpperCase(),
    o.subtotal.toFixed(2),
    o.taxAmount.toFixed(2),
    o.total.toFixed(2),
    Math.round(o.total * o.exchangeRate)
  ])

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
  const encodedUri = encodeURI(csvContent)
  const link = document.createElement('a')
  link.setAttribute('href', encodedUri)
  link.setAttribute('download', `quickpos_sales_report_${new Date().toISOString().slice(0, 10)}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  showToast('Export Successful', 'Downloaded sales transactions as CSV report', 'success')
}
</script>

<template>
  <div class="sales-analytics-view">
    <!-- Top Financial Metric Cards -->
    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-icon green">💰</div>
        <div class="metric-data">
          <span class="metric-label">Total Revenue</span>
          <span class="metric-value text-emerald">{{ formatUSD(totalRevenue) }}</span>
          <span v-if="showDualCurrency" class="metric-sub">{{ new Intl.NumberFormat('km-KH').format(Math.round(totalRevenue * exchangeRate)) }} ៛</span>
        </div>
      </div>

      <div class="metric-card">
        <div class="metric-icon blue">🧾</div>
        <div class="metric-data">
          <span class="metric-label">Orders Completed</span>
          <span class="metric-value">{{ totalOrders }}</span>
          <span class="metric-sub">Across all payment modes</span>
        </div>
      </div>

      <div class="metric-card">
        <div class="metric-icon purple">🛍️</div>
        <div class="metric-data">
          <span class="metric-label">Total Items Sold</span>
          <span class="metric-value">{{ totalItemsSold }}</span>
          <span class="metric-sub">Units dispensed</span>
        </div>
      </div>

      <div class="metric-card">
        <div class="metric-icon amber">📈</div>
        <div class="metric-data">
          <span class="metric-label">Average Order Value</span>
          <span class="metric-value">{{ formatUSD(avgOrderValue) }}</span>
          <span v-if="showDualCurrency" class="metric-sub">{{ new Intl.NumberFormat('km-KH').format(Math.round(avgOrderValue * exchangeRate)) }} ៛</span>
        </div>
      </div>
    </div>

    <!-- Filter & Action Controls -->
    <div class="sales-controls-bar">
      <div class="search-and-filter">
        <div class="search-input-box">
          <span class="search-icon">🔍</span>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search by Order #, customer or item..."
            class="filter-text-input"
          />
          <button v-if="searchQuery" class="clear-search" @click="searchQuery = ''">✕</button>
        </div>

        <select v-model="paymentFilter" class="filter-dropdown">
          <option value="All">All Payment Modes</option>
          <option value="cash">💵 Cash Only</option>
          <option value="card">💳 Card Only</option>
          <option value="qr">📱 KHQR / Mobile Only</option>
        </select>
      </div>

      <button class="btn-export-csv" @click="exportToCSV">
        <span class="export-ico">📥</span>
        <span>Export CSV Report</span>
      </button>
    </div>

    <!-- Transactions Table -->
    <div class="transactions-card">
      <table class="orders-table">
        <thead>
          <tr>
            <th>Order No</th>
            <th>Date & Time</th>
            <th>Type / Customer</th>
            <th>Items Dispensed</th>
            <th>Payment</th>
            <th>Subtotal</th>
            <th>Total Paid</th>
            <th class="text-right">Receipt</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="ord in filteredOrders" :key="ord.id">
            <td>
              <code class="order-code">#{{ ord.orderNumber }}</code>
            </td>
            <td class="date-column">{{ formatDate(ord.createdAt) }}</td>
            <td>
              <div class="type-customer-cell">
                <span class="service-type-badge">
                  {{ ord.orderType === 'dine_in' ? '🍽️ Dine-in' : ord.orderType === 'takeaway' ? '🛍️ Takeout' : '🛵 Delivery' }}
                </span>
                <span v-if="ord.customerName" class="customer-tag">{{ ord.customerName }}</span>
              </div>
            </td>
            <td>
              <div class="items-bubble-wrapper" :title="ord.items.map((i) => `${i.name} (x${i.quantity})`).join(', ')">
                <span class="qty-pill">{{ ord.items.reduce((s, i) => s + i.quantity, 0) }} items</span>
                <span class="items-list-preview">
                  {{ ord.items.map((i) => `${i.name} (x${i.quantity})`).join(', ') }}
                </span>
              </div>
            </td>
            <td>
              <span class="payment-method-chip" :class="ord.paymentMethod">
                {{ ord.paymentMethod === 'cash' ? '💵 Cash' : ord.paymentMethod === 'card' ? '💳 Card' : '📱 KHQR' }}
              </span>
            </td>
            <td>{{ formatUSD(ord.subtotal) }}</td>
            <td>
              <div class="paid-amount-stack">
                <strong class="paid-usd">{{ formatUSD(ord.total) }}</strong>
                <span v-if="showDualCurrency" class="paid-khr">{{ new Intl.NumberFormat('km-KH').format(Math.round(ord.total * ord.exchangeRate)) }} ៛</span>
              </div>
            </td>
            <td class="text-right">
              <button class="btn-open-receipt" @click="viewReceipt(ord)">
                📄 View
              </button>
            </td>
          </tr>

          <tr v-if="filteredOrders.length === 0">
            <td colspan="8" class="empty-table-state">
              <div class="empty-sales-box">
                <span class="empty-sales-icon">📊</span>
                <h4>No transactions found</h4>
                <p>Complete a transaction in the Register tab to see sales records here.</p>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.sales-analytics-view {
  padding: 1.5rem;
  max-width: 1280px;
  margin: 0 auto;
}

/* Metrics Grid */
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 1.15rem;
  margin-bottom: 1.5rem;
}

.metric-card {
  background: #ffffff;
  border-radius: var(--radius-lg);
  padding: 1.25rem;
  display: flex;
  align-items: center;
  gap: 1.15rem;
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow-sm);
  transition: all 0.2s;
}

.metric-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.metric-icon {
  width: 54px;
  height: 54px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.75rem;
}

.metric-icon.green { background: var(--success-50); }
.metric-icon.blue { background: var(--primary-50); }
.metric-icon.purple { background: #faf5ff; }
.metric-icon.amber { background: var(--warning-50); }

.metric-data {
  display: flex;
  flex-direction: column;
}

.metric-label {
  font-size: 0.8rem;
  color: var(--text-secondary);
  font-weight: 600;
}

.metric-value {
  font-size: 1.6rem;
  font-weight: 800;
  color: var(--text-primary);
  font-family: var(--font-mono);
  line-height: 1.15;
}

.text-emerald {
  color: var(--success-600);
}

.metric-sub {
  font-size: 0.725rem;
  color: var(--text-muted);
  margin-top: 2px;
  font-weight: 600;
}

/* Controls Bar */
.sales-controls-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.15rem;
  flex-wrap: wrap;
}

.search-and-filter {
  display: flex;
  gap: 0.75rem;
  flex: 1;
}

.search-input-box {
  display: flex;
  align-items: center;
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  padding: 0.55rem 0.85rem;
  flex: 1;
  max-width: 420px;
  box-shadow: var(--shadow-sm);
}

.search-input-box:focus-within {
  border-color: var(--primary-500);
}

.search-icon {
  margin-right: 0.5rem;
  opacity: 0.6;
}

.filter-text-input {
  border: none;
  background: transparent;
  width: 100%;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  outline: none;
}

.clear-search {
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
}

.filter-dropdown {
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  padding: 0.55rem 0.85rem;
  font-size: 0.85rem;
  font-family: var(--font-sans);
  font-weight: 600;
  cursor: pointer;
  outline: none;
  box-shadow: var(--shadow-sm);
}

.btn-export-csv {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  background: #ffffff;
  border: 1px solid var(--border-light);
  color: var(--text-primary);
  padding: 0.65rem 1.15rem;
  border-radius: var(--radius-md);
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
  box-shadow: var(--shadow-sm);
  transition: all 0.2s;
}

.btn-export-csv:hover {
  background: var(--bg-subtle);
  border-color: #cbd5e1;
}

/* Transactions Card Table */
.transactions-card {
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.orders-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.875rem;
}

.orders-table th {
  background: var(--bg-subtle);
  padding: 0.95rem 1.15rem;
  font-weight: 700;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-light);
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.orders-table td {
  padding: 0.95rem 1.15rem;
  border-bottom: 1px solid var(--border-light);
  vertical-align: middle;
}

.order-code {
  font-family: var(--font-mono);
  font-weight: 800;
  color: var(--text-primary);
  background: var(--bg-subtle);
  padding: 0.2rem 0.5rem;
  border-radius: 6px;
  border: 1px solid var(--border-light);
}

.date-column {
  font-size: 0.8rem;
  color: var(--text-secondary);
  white-space: nowrap;
}

.type-customer-cell {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.service-type-badge {
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--bg-subtle);
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  display: inline-block;
  width: fit-content;
}

.customer-tag {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--primary-600);
}

.items-bubble-wrapper {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  max-width: 260px;
}

.qty-pill {
  background: var(--bg-subtle);
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  white-space: nowrap;
}

.items-list-preview {
  font-size: 0.775rem;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.payment-method-chip {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.25rem 0.6rem;
  border-radius: 6px;
}

.payment-method-chip.cash {
  background: var(--success-50);
  color: var(--success-600);
}

.payment-method-chip.card {
  background: var(--primary-50);
  color: var(--primary-600);
}

.payment-method-chip.qr {
  background: #faf5ff;
  color: #7e22ce;
}

.paid-amount-stack {
  display: flex;
  flex-direction: column;
}

.paid-usd {
  font-family: var(--font-mono);
  font-weight: 800;
  color: var(--success-600);
  font-size: 0.95rem;
}

.paid-khr {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.text-right {
  text-align: right;
}

.btn-open-receipt {
  background: #ffffff;
  border: 1px solid var(--border-light);
  padding: 0.35rem 0.75rem;
  border-radius: var(--radius-sm);
  font-weight: 700;
  font-size: 0.8rem;
  cursor: pointer;
  color: var(--text-secondary);
  transition: all 0.2s;
}

.btn-open-receipt:hover {
  background: var(--primary-50);
  border-color: var(--primary-500);
  color: var(--primary-600);
}

.empty-table-state {
  text-align: center;
  padding: 3.5rem;
}

.empty-sales-icon {
  font-size: 2.75rem;
  display: block;
  margin-bottom: 0.5rem;
  opacity: 0.4;
}

.empty-sales-box h4 {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--text-secondary);
}

.empty-sales-box p {
  font-size: 0.8rem;
  color: var(--text-muted);
  margin-top: 0.35rem;
}
</style>
