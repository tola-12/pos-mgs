<script setup lang="ts">
import { usePos } from '../composables/usePos'

const { selectedReceipt, showDualCurrency, storeSettings, formatUSD, formatKHR, showToast } = usePos()

function formatDate(isoStr: string): string {
  try {
    const d = new Date(isoStr)
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }) + ' ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return isoStr
  }
}

function printReceipt() {
  window.print()
}

function copyReceiptInfo() {
  if (!selectedReceipt.value) return
  const r = selectedReceipt.value
  const text = `Order #${r.orderNumber}\nDate: ${formatDate(r.createdAt)}\nTotal: $${r.total.toFixed(2)}\nPayment: ${r.paymentMethod.toUpperCase()}`
  navigator.clipboard.writeText(text).then(() => {
    showToast('Copied', 'Receipt summary copied to clipboard', 'success')
  })
}

function closeModal() {
  selectedReceipt.value = null
}
</script>

<template>
  <div v-if="selectedReceipt" class="modal-backdrop" @click.self="closeModal">
    <div class="receipt-dialog">
      <!-- Top controls -->
      <div class="dialog-top-bar">
        <span class="dialog-title">Order Complete</span>
        <button class="dialog-close-btn" @click="closeModal">✕</button>
      </div>

      <!-- Realistic Paper Receipt Area -->
      <div class="paper-receipt-container">
        <!-- Zigzag paper top -->
        <div class="paper-edge top"></div>

        <div class="receipt-paper" id="printable-receipt">
          <!-- Store Header -->
          <div class="receipt-header">
            <div class="store-brand-badge">🛍️</div>
            <h2 class="store-name">{{ storeSettings.storeName.toUpperCase() }}</h2>
            <p class="store-meta">{{ storeSettings.address }}</p>
            <p class="store-meta">Tel: {{ storeSettings.phone }}</p>
            <p class="store-meta">Station: POS-01 • Cashier: {{ selectedReceipt.cashierName || 'Staff' }}</p>
          </div>

          <div class="paper-dashed-line"></div>

          <!-- Order Meta Info -->
          <div class="order-details-grid">
            <div class="order-detail-row">
              <span class="detail-label">Order No:</span>
              <strong class="detail-val">#{{ selectedReceipt.orderNumber }}</strong>
            </div>
            <div class="order-detail-row">
              <span class="detail-label">Date:</span>
              <span class="detail-val">{{ formatDate(selectedReceipt.createdAt) }}</span>
            </div>
            <div class="order-detail-row">
              <span class="detail-label">Type:</span>
              <span class="detail-val type-tag">
                {{ selectedReceipt.orderType === 'dine_in' ? '🍽️ Dine-in' : selectedReceipt.orderType === 'takeaway' ? '🛍️ Takeout' : '🛵 Delivery' }}
              </span>
            </div>
            <div v-if="selectedReceipt.customerName" class="order-detail-row">
              <span class="detail-label">Customer / Table:</span>
              <strong class="detail-val">{{ selectedReceipt.customerName }}</strong>
            </div>
          </div>

          <div class="paper-dashed-line"></div>

          <!-- Items Table -->
          <table class="receipt-items-table">
            <thead>
              <tr>
                <th class="th-item">Description</th>
                <th class="th-qty">Qty</th>
                <th class="th-price">Price</th>
                <th class="th-total">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in selectedReceipt.items" :key="item.productId">
                <td class="td-item">{{ item.name }}</td>
                <td class="td-qty">x{{ item.quantity }}</td>
                <td class="td-price">${{ item.price.toFixed(2) }}</td>
                <td class="td-total">${{ item.total.toFixed(2) }}</td>
              </tr>
            </tbody>
          </table>

          <div class="paper-dashed-line"></div>

          <!-- Totals Breakdown -->
          <div class="receipt-totals-list">
            <div class="tot-row">
              <span>Subtotal</span>
              <span>${{ selectedReceipt.subtotal.toFixed(2) }}</span>
            </div>
            <div v-if="selectedReceipt.discountAmount > 0" class="tot-row discount-row">
              <span>Discount ({{ (selectedReceipt.discountRate * 100).toFixed(0) }}%)</span>
              <span>-${{ selectedReceipt.discountAmount.toFixed(2) }}</span>
            </div>
            <div class="tot-row">
              <span>VAT Tax ({{ (selectedReceipt.taxRate * 100).toFixed(0) }}%)</span>
              <span>${{ selectedReceipt.taxAmount.toFixed(2) }}</span>
            </div>

            <div class="paper-solid-line"></div>

            <div class="tot-row grand-total-row">
              <span>TOTAL (USD)</span>
              <span>${{ selectedReceipt.total.toFixed(2) }}</span>
            </div>
            <div v-if="showDualCurrency" class="tot-row khr-total-row">
              <span>TOTAL (KHR)</span>
              <span>{{ new Intl.NumberFormat('km-KH').format(Math.round(selectedReceipt.total * selectedReceipt.exchangeRate)) }} ៛</span>
            </div>

            <div class="paper-dashed-line"></div>

            <div class="tot-row pay-row">
              <span>Payment Mode</span>
              <strong class="pay-method-badge">{{ selectedReceipt.paymentMethod.toUpperCase() }}</strong>
            </div>
            <div class="tot-row">
              <span>Amount Tendered</span>
              <span>${{ selectedReceipt.amountPaid.toFixed(2) }}</span>
            </div>
            <div class="tot-row change-row">
              <span>Change Returned</span>
              <strong>${{ selectedReceipt.change.toFixed(2) }}</strong>
            </div>
            <div v-if="showDualCurrency && selectedReceipt.change > 0" class="tot-row khr-change-row">
              <span>Change (KHR)</span>
              <span>{{ new Intl.NumberFormat('km-KH').format(Math.round(selectedReceipt.change * selectedReceipt.exchangeRate)) }} ៛</span>
            </div>
          </div>

          <!-- Barcode & Greetings -->
          <div class="receipt-footer">
            <div class="barcode-graphic">
              ||| | ||| || |||| | ||||| || ||| || |||
            </div>
            <div class="barcode-num">*{{ selectedReceipt.orderNumber }}*</div>
            <p class="thank-you-msg">{{ storeSettings.receiptMessage }}</p>
            <p class="tax-invoice-note">Please retain this receipt for warranty and returns.</p>
          </div>
        </div>

        <!-- Zigzag paper bottom -->
        <div class="paper-edge bottom"></div>
      </div>

      <!-- Action Footer -->
      <div class="dialog-actions-bar">
        <button class="action-btn-copy" title="Copy text summary" @click="copyReceiptInfo">
          📋 Copy
        </button>
        <button class="action-btn-print" @click="printReceipt">
          🖨️ Print Receipt
        </button>
        <button class="action-btn-next" @click="closeModal">
          ✓ Next Customer
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.75);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 1rem;
  animation: fadeIn 0.2s ease;
}

.receipt-dialog {
  background: #ffffff;
  width: 100%;
  max-width: 440px;
  border-radius: var(--radius-xl);
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
  display: flex;
  flex-direction: column;
  max-height: 94vh;
  overflow: hidden;
  animation: slideInUp 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.dialog-top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.25rem;
  background: #0f172a;
  color: #ffffff;
}

.dialog-title {
  font-weight: 700;
  font-size: 0.95rem;
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.dialog-title::before {
  content: '';
  width: 8px;
  height: 8px;
  background: #10b981;
  border-radius: 50%;
  display: inline-block;
}

.dialog-close-btn {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: #ffffff;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.dialog-close-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.paper-receipt-container {
  flex: 1;
  overflow-y: auto;
  background: #f1f5f9;
  padding: 1.25rem 1.5rem;
  position: relative;
}

.receipt-paper {
  background: #ffffff;
  padding: 1.75rem 1.5rem;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.06);
  border-radius: 4px;
  font-family: var(--font-mono);
  color: #1e293b;
  position: relative;
}

.receipt-header {
  text-align: center;
}

.store-brand-badge {
  font-size: 2rem;
  margin-bottom: 0.35rem;
}

.store-name {
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: #0f172a;
}

.store-meta {
  font-size: 0.725rem;
  color: #64748b;
  margin-top: 2px;
}

.paper-dashed-line {
  border-top: 1.5px dashed #cbd5e1;
  margin: 0.85rem 0;
}

.paper-solid-line {
  border-top: 2px solid #0f172a;
  margin: 0.6rem 0;
}

.order-details-grid {
  font-size: 0.775rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.order-detail-row {
  display: flex;
  justify-content: space-between;
}

.detail-label {
  color: #64748b;
}

.type-tag {
  background: #f1f5f9;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
  font-weight: 600;
}

.receipt-items-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.775rem;
}

.receipt-items-table th {
  text-align: left;
  padding-bottom: 0.4rem;
  color: #64748b;
  font-weight: 600;
  text-transform: uppercase;
}

.th-qty, .td-qty {
  text-align: center;
  width: 15%;
}

.th-price, .td-price {
  text-align: right;
  width: 20%;
}

.th-total, .td-total {
  text-align: right;
  width: 22%;
  font-weight: 700;
}

.td-item {
  width: 43%;
  font-weight: 600;
}

.receipt-totals-list {
  font-size: 0.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.tot-row {
  display: flex;
  justify-content: space-between;
  color: #334155;
}

.discount-row {
  color: var(--success-600);
  font-weight: 600;
}

.grand-total-row {
  font-size: 1.15rem;
  font-weight: 800;
  color: #0f172a;
}

.khr-total-row {
  font-size: 0.95rem;
  font-weight: 800;
  color: #2563eb;
}

.pay-method-badge {
  background: #0f172a;
  color: #ffffff;
  padding: 0.1rem 0.45rem;
  border-radius: 4px;
  font-size: 0.7rem;
}

.change-row {
  font-size: 0.9rem;
  color: var(--success-600);
}

.khr-change-row {
  font-size: 0.75rem;
  color: var(--success-600);
}

.receipt-footer {
  text-align: center;
  margin-top: 1.25rem;
}

.barcode-graphic {
  font-family: var(--font-mono);
  font-size: 1.25rem;
  letter-spacing: 2px;
  color: #1e293b;
  font-weight: 900;
  user-select: none;
}

.barcode-num {
  font-size: 0.7rem;
  color: #64748b;
  letter-spacing: 1px;
}

.thank-you-msg {
  font-weight: 700;
  font-size: 0.85rem;
  margin-top: 0.65rem;
  color: #0f172a;
}

.tax-invoice-note {
  font-size: 0.675rem;
  color: #94a3b8;
  margin-top: 0.2rem;
}

/* Dialog Actions Bar */
.dialog-actions-bar {
  display: flex;
  gap: 0.75rem;
  padding: 1rem 1.25rem;
  background: #ffffff;
  border-top: 1px solid var(--border-light);
}

.action-btn-copy {
  padding: 0.7rem 0.9rem;
  border: 1px solid var(--border-light);
  background: #ffffff;
  border-radius: var(--radius-md);
  font-weight: 600;
  cursor: pointer;
}

.action-btn-print {
  flex: 1;
  padding: 0.7rem;
  border: 1px solid var(--border-light);
  background: #f8fafc;
  border-radius: var(--radius-md);
  font-weight: 700;
  font-size: 0.875rem;
  color: #1e293b;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn-print:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.action-btn-next {
  flex: 1;
  padding: 0.7rem;
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: #ffffff;
  border: none;
  border-radius: var(--radius-md);
  font-weight: 700;
  font-size: 0.875rem;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);
  transition: all 0.2s;
}

.action-btn-next:hover {
  transform: translateY(-1px);
}

@media print {
  body * {
    visibility: hidden;
  }
  #printable-receipt,
  #printable-receipt * {
    visibility: visible;
  }
  #printable-receipt {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    margin: 0;
    padding: 0;
    box-shadow: none;
  }
  .dialog-top-bar,
  .dialog-actions-bar,
  .modal-backdrop {
    display: none !important;
  }
}
</style>
