<script setup lang="ts">
import { usePos } from '../composables/usePos'

const { selectedReceipt } = usePos()

function formatPrice(val: number): string {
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

function printReceipt() {
  window.print()
}

function closeModal() {
  selectedReceipt.value = null
}
</script>

<template>
  <div v-if="selectedReceipt" class="modal-overlay" @click.self="closeModal">
    <div class="receipt-card">
      <button class="close-icon" @click="closeModal">✕</button>

      <!-- Printable area -->
      <div class="receipt-content" id="printable-receipt">
        <div class="receipt-header">
          <div class="store-icon">🛍️</div>
          <h2>QUICKPOS STORE</h2>
          <p class="store-subtitle">123 Market Street, Suite 400</p>
          <p class="store-subtitle">Tel: +1 (555) 019-2834</p>
        </div>

        <div class="receipt-meta">
          <div class="meta-row">
            <span>Order No:</span>
            <strong>#{{ selectedReceipt.orderNumber }}</strong>
          </div>
          <div class="meta-row">
            <span>Date:</span>
            <span>{{ formatDate(selectedReceipt.createdAt) }}</span>
          </div>
          <div class="meta-row">
            <span>Payment:</span>
            <span class="pay-tag">{{ selectedReceipt.paymentMethod.toUpperCase() }}</span>
          </div>
        </div>

        <div class="divider"></div>

        <table class="receipt-table">
          <thead>
            <tr>
              <th class="col-item">Item</th>
              <th class="col-qty">Qty</th>
              <th class="col-price">Price</th>
              <th class="col-total">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in selectedReceipt.items" :key="item.productId">
              <td class="col-item">{{ item.name }}</td>
              <td class="col-qty">x{{ item.quantity }}</td>
              <td class="col-price">{{ formatPrice(item.price) }}</td>
              <td class="col-total">{{ formatPrice(item.total) }}</td>
            </tr>
          </tbody>
        </table>

        <div class="divider"></div>

        <div class="totals-section">
          <div class="total-row">
            <span>Subtotal</span>
            <span>{{ formatPrice(selectedReceipt.subtotal) }}</span>
          </div>
          <div v-if="selectedReceipt.discountAmount > 0" class="total-row discount">
            <span>Discount ({{ (selectedReceipt.discountRate * 100).toFixed(0) }}%)</span>
            <span>-{{ formatPrice(selectedReceipt.discountAmount) }}</span>
          </div>
          <div class="total-row">
            <span>Tax ({{ (selectedReceipt.taxRate * 100).toFixed(0) }}%)</span>
            <span>{{ formatPrice(selectedReceipt.taxAmount) }}</span>
          </div>
          <div class="total-row grand-total">
            <span>TOTAL</span>
            <span>{{ formatPrice(selectedReceipt.total) }}</span>
          </div>

          <div class="divider-light"></div>

          <div class="total-row">
            <span>Amount Paid</span>
            <span>{{ formatPrice(selectedReceipt.amountPaid) }}</span>
          </div>
          <div class="total-row">
            <span>Change</span>
            <span>{{ formatPrice(selectedReceipt.change) }}</span>
          </div>
        </div>

        <div class="barcode-container">
          <div class="barcode">|||| | | ||| | ||||| || |||| |||</div>
          <p class="thank-you">Thank you for your purchase!</p>
          <p class="keep-receipt">Please keep this receipt for your records.</p>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="modal-actions">
        <button class="action-btn print" @click="printReceipt">
          <span>🖨️ Print Receipt</span>
        </button>
        <button class="action-btn done" @click="closeModal">
          <span>Done / Next Sale</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.75);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 1rem;
}

.receipt-card {
  background: #ffffff;
  color: #1e293b;
  width: 100%;
  max-width: 420px;
  border-radius: 16px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.25);
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  max-height: 90vh;
}

.close-icon {
  position: absolute;
  top: 12px;
  right: 12px;
  background: #f1f5f9;
  border: none;
  font-size: 1rem;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
  transition: all 0.2s;
}

.close-icon:hover {
  background: #e2e8f0;
  color: #0f172a;
}

.receipt-content {
  padding: 1.75rem 1.75rem 1rem 1.75rem;
  overflow-y: auto;
  font-family: 'Courier New', Courier, monospace;
}

.receipt-header {
  text-align: center;
  margin-bottom: 1rem;
}

.store-icon {
  font-size: 2rem;
  margin-bottom: 0.25rem;
}

.receipt-header h2 {
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: #0f172a;
}

.store-subtitle {
  font-size: 0.75rem;
  color: #64748b;
  margin: 0.1rem 0;
}

.receipt-meta {
  font-size: 0.8rem;
  color: #334155;
  margin: 0.75rem 0;
}

.meta-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.25rem;
}

.pay-tag {
  background: #f1f5f9;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
  font-weight: 600;
}

.divider {
  border-top: 1.5px dashed #cbd5e1;
  margin: 0.75rem 0;
}

.divider-light {
  border-top: 1px dashed #e2e8f0;
  margin: 0.5rem 0;
}

.receipt-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
}

.receipt-table th {
  text-align: left;
  padding-bottom: 0.4rem;
  font-size: 0.75rem;
  color: #64748b;
  text-transform: uppercase;
}

.receipt-table td {
  padding: 0.3rem 0;
}

.col-item {
  width: 50%;
}
.col-qty {
  width: 15%;
  text-align: center;
}
.col-price {
  width: 15%;
  text-align: right;
}
.col-total {
  width: 20%;
  text-align: right;
  font-weight: 600;
}

.totals-section {
  font-size: 0.85rem;
}

.total-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.3rem;
  color: #334155;
}

.total-row.discount {
  color: #16a34a;
}

.total-row.grand-total {
  font-size: 1.1rem;
  font-weight: 800;
  color: #0f172a;
  margin: 0.4rem 0;
}

.barcode-container {
  text-align: center;
  margin-top: 1.25rem;
}

.barcode {
  letter-spacing: 3px;
  font-weight: 900;
  font-size: 1.1rem;
  color: #334155;
  user-select: none;
}

.thank-you {
  font-weight: 700;
  font-size: 0.85rem;
  margin-top: 0.5rem;
  color: #0f172a;
}

.keep-receipt {
  font-size: 0.7rem;
  color: #64748b;
  margin-top: 0.2rem;
}

.modal-actions {
  display: flex;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
}

.action-btn {
  flex: 1;
  padding: 0.7rem;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
}

.action-btn.print {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
}

.action-btn.print:hover {
  background: #f1f5f9;
}

.action-btn.done {
  background: #2563eb;
  color: #ffffff;
}

.action-btn.done:hover {
  background: #1d4ed8;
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
  }
  .close-icon,
  .modal-actions {
    display: none !important;
  }
}
</style>

