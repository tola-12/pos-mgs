<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePos } from '../composables/usePos'
import type { Product, PaymentMethod } from '../types/pos'

const {
  products,
  categories,
  cart,
  subtotal,
  discountRate,
  discountAmount,
  taxRate,
  taxAmount,
  total,
  totalCartItems,
  addToCart,
  updateQuantity,
  removeFromCart,
  clearCart,
  completeCheckout
} = usePos()

const searchQuery = ref('')
const selectedCategory = ref('All')
const paymentMethod = ref<PaymentMethod>('cash')
const cashReceived = ref<number | ''>('')
const checkoutError = ref('')

const filteredProducts = computed(() => {
  return products.value.filter((p) => {
    const matchCat =
      selectedCategory.value === 'All' || p.category === selectedCategory.value
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.value.toLowerCase())
    return matchCat && matchSearch
  })
})

function formatCurrency(val: number): string {
  return '$' + val.toFixed(2)
}

function handleAdd(product: Product) {
  checkoutError.value = ''
  addToCart(product)
}

function setQuickCash(amount: number) {
  cashReceived.value = amount
  checkoutError.value = ''
}

function setExactCash() {
  cashReceived.value = Math.ceil(total.value * 100) / 100
  checkoutError.value = ''
}

const changeAmount = computed(() => {
  if (typeof cashReceived.value !== 'number') return 0
  return Math.max(0, cashReceived.value - total.value)
})

function onCheckout() {
  checkoutError.value = ''

  if (cart.value.length === 0) {
    checkoutError.value = 'Please add products to the cart first.'
    return
  }

  let paid = total.value
  if (paymentMethod.value === 'cash') {
    if (typeof cashReceived.value !== 'number' || cashReceived.value < total.value) {
      checkoutError.value = `Insufficient cash paid. Total due is ${formatCurrency(total.value)}`
      return
    }
    paid = cashReceived.value
  }

  const result = completeCheckout(paymentMethod.value, paid)
  if (!result.success) {
    checkoutError.value = result.error || 'Checkout failed.'
  } else {
    // Reset inputs
    cashReceived.value = ''
  }
}
</script>

<template>
  <div class="pos-register">
    <!-- Left Section: Catalog & Filter -->
    <section class="catalog-section">
      <!-- Search & Filters -->
      <div class="filter-bar">
        <div class="search-box">
          <span class="search-icon">🔍</span>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search product name or SKU..."
          />
          <button v-if="searchQuery" class="clear-search" @click="searchQuery = ''">✕</button>
        </div>

        <div class="categories-scroll">
          <button
            v-for="cat in categories"
            :key="cat"
            class="cat-chip"
            :class="{ active: selectedCategory === cat }"
            @click="selectedCategory = cat"
          >
            {{ cat }}
          </button>
        </div>
      </div>

      <!-- Products Grid -->
      <div v-if="filteredProducts.length > 0" class="products-grid">
        <div
          v-for="prod in filteredProducts"
          :key="prod.id"
          class="product-card"
          :class="{ 'out-of-stock': prod.stock <= 0 }"
          @click="prod.stock > 0 && handleAdd(prod)"
        >
          <div class="prod-badge-row">
            <span class="sku-tag">{{ prod.sku }}</span>
            <span
              class="stock-badge"
              :class="{
                'stock-low': prod.stock > 0 && prod.stock <= 5,
                'stock-out': prod.stock <= 0
              }"
            >
              {{ prod.stock > 0 ? `${prod.stock} in stock` : 'Out of stock' }}
            </span>
          </div>

          <div class="prod-icon">{{ prod.icon }}</div>

          <div class="prod-info">
            <h3 class="prod-name">{{ prod.name }}</h3>
            <span class="prod-category">{{ prod.category }}</span>
          </div>

          <div class="prod-footer">
            <span class="prod-price">{{ formatCurrency(prod.price) }}</span>
            <button
              class="add-btn"
              :disabled="prod.stock <= 0"
              @click.stop="handleAdd(prod)"
            >
              + Add
            </button>
          </div>
        </div>
      </div>

      <div v-else class="empty-products">
        <p>No products found matching "{{ searchQuery }}".</p>
      </div>
    </section>

    <!-- Right Section: Cart & Checkout -->
    <aside class="order-panel">
      <div class="order-header">
        <div class="order-title">
          <h2>Current Order</h2>
          <span class="item-count">{{ totalCartItems }} items</span>
        </div>
        <button
          v-if="cart.length > 0"
          class="clear-cart-btn"
          title="Clear Cart"
          @click="clearCart"
        >
          🗑️ Clear
        </button>
      </div>

      <!-- Cart Items List -->
      <div class="cart-items-wrapper">
        <div v-if="cart.length === 0" class="empty-cart">
          <div class="empty-cart-icon">🛒</div>
          <p>No items in cart</p>
          <small>Click products on the left to add them</small>
        </div>

        <div v-else class="cart-list">
          <div v-for="item in cart" :key="item.product.id" class="cart-item">
            <div class="cart-item-icon">{{ item.product.icon }}</div>

            <div class="cart-item-details">
              <div class="cart-item-name">{{ item.product.name }}</div>
              <div class="cart-item-price">{{ formatCurrency(item.product.price) }} each</div>
            </div>

            <div class="quantity-controls">
              <button
                class="qty-btn"
                @click="updateQuantity(item.product.id, item.quantity - 1)"
              >
                -
              </button>
              <span class="qty-num">{{ item.quantity }}</span>
              <button
                class="qty-btn"
                :disabled="item.quantity >= item.product.stock"
                @click="updateQuantity(item.product.id, item.quantity + 1)"
              >
                +
              </button>
            </div>

            <div class="cart-item-total">
              {{ formatCurrency(item.product.price * item.quantity) }}
            </div>

            <button
              class="delete-item-btn"
              title="Remove"
              @click="removeFromCart(item.product.id)"
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      <!-- Order Summary -->
      <div class="order-summary-box">
        <!-- Discount Buttons -->
        <div class="discount-selector">
          <span class="discount-label">Discount:</span>
          <div class="discount-pills">
            <button
              v-for="rate in [0, 0.05, 0.1, 0.15]"
              :key="rate"
              class="disc-btn"
              :class="{ active: discountRate === rate }"
              @click="discountRate = rate"
            >
              {{ rate === 0 ? '0%' : `${rate * 100}%` }}
            </button>
          </div>
        </div>

        <div class="summary-line">
          <span>Subtotal</span>
          <span>{{ formatCurrency(subtotal) }}</span>
        </div>

        <div v-if="discountAmount > 0" class="summary-line discount">
          <span>Discount</span>
          <span>-{{ formatCurrency(discountAmount) }}</span>
        </div>

        <div class="summary-line">
          <span>Tax ({{ (taxRate * 100).toFixed(0) }}%)</span>
          <span>{{ formatCurrency(taxAmount) }}</span>
        </div>

        <div class="summary-line total-line">
          <span>Total Amount</span>
          <span class="total-price">{{ formatCurrency(total) }}</span>
        </div>
      </div>

      <!-- Payment Section -->
      <div class="payment-section">
        <label class="pay-title">Payment Method</label>
        <div class="payment-methods">
          <button
            class="pay-btn"
            :class="{ active: paymentMethod === 'cash' }"
            @click="paymentMethod = 'cash'"
          >
            💵 Cash
          </button>
          <button
            class="pay-btn"
            :class="{ active: paymentMethod === 'card' }"
            @click="paymentMethod = 'card'"
          >
            💳 Card
          </button>
          <button
            class="pay-btn"
            :class="{ active: paymentMethod === 'qr' }"
            @click="paymentMethod = 'qr'"
          >
            📱 QR Code
          </button>
        </div>

        <!-- Cash Calculations -->
        <div v-if="paymentMethod === 'cash'" class="cash-inputs">
          <div class="cash-input-row">
            <label>Amount Received:</label>
            <div class="input-with-symbol">
              <span>$</span>
              <input
                v-model.number="cashReceived"
                type="number"
                step="0.5"
                min="0"
                placeholder="0.00"
              />
            </div>
          </div>

          <!-- Quick Cash Buttons -->
          <div class="quick-cash-row">
            <button class="qc-btn" @click="setExactCash">Exact</button>
            <button class="qc-btn" @click="setQuickCash(10)">$10</button>
            <button class="qc-btn" @click="setQuickCash(20)">$20</button>
            <button class="qc-btn" @click="setQuickCash(50)">$50</button>
            <button class="qc-btn" @click="setQuickCash(100)">$100</button>
          </div>

          <div class="change-preview" :class="{ 'has-change': changeAmount > 0 }">
            <span>Change Due:</span>
            <strong>{{ formatCurrency(changeAmount) }}</strong>
          </div>
        </div>

        <!-- Error alert -->
        <div v-if="checkoutError" class="checkout-error">
          ⚠️ {{ checkoutError }}
        </div>

        <!-- Checkout Button -->
        <button
          class="checkout-submit-btn"
          :disabled="cart.length === 0"
          @click="onCheckout"
        >
          Pay {{ formatCurrency(total) }}
        </button>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.pos-register {
  display: flex;
  height: calc(100vh - 65px);
  background: #f1f5f9;
  overflow: hidden;
}

/* Left Catalog */
.catalog-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 1.25rem;
  overflow-y: auto;
  border-right: 1px solid #cbd5e1;
}

.filter-bar {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.search-box {
  display: flex;
  align-items: center;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 0.5rem 0.75rem;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.search-icon {
  margin-right: 0.5rem;
  font-size: 1rem;
}

.search-box input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 0.95rem;
  color: #1e293b;
  background: transparent;
}

.clear-search {
  background: transparent;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  font-size: 0.9rem;
}

.categories-scroll {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  padding-bottom: 0.25rem;
}

.cat-chip {
  padding: 0.4rem 0.9rem;
  border-radius: 9999px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #475569;
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.cat-chip:hover {
  background: #e2e8f0;
}

.cat-chip.active {
  background: #1e293b;
  color: #ffffff;
  border-color: #1e293b;
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 1rem;
}

.product-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 0.85rem;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  position: relative;
}

.product-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 12px -2px rgba(0, 0, 0, 0.1);
  border-color: #3b82f6;
}

.product-card.out-of-stock {
  opacity: 0.55;
  cursor: not-allowed;
  filter: grayscale(0.5);
}

.prod-badge-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.7rem;
  margin-bottom: 0.4rem;
}

.sku-tag {
  color: #94a3b8;
  font-family: monospace;
}

.stock-badge {
  color: #16a34a;
  background: #dcfce7;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  font-weight: 600;
}

.stock-badge.stock-low {
  color: #d97706;
  background: #fef3c7;
}

.stock-badge.stock-out {
  color: #dc2626;
  background: #fee2e2;
}

.prod-icon {
  font-size: 2.75rem;
  text-align: center;
  margin: 0.5rem 0;
  user-select: none;
}

.prod-info {
  flex: 1;
}

.prod-name {
  font-size: 0.95rem;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 0.15rem;
}

.prod-category {
  font-size: 0.75rem;
  color: #64748b;
}

.prod-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 0.75rem;
  padding-top: 0.5rem;
  border-top: 1px solid #f1f5f9;
}

.prod-price {
  font-size: 1.05rem;
  font-weight: 700;
  color: #2563eb;
}

.add-btn {
  background: #2563eb;
  color: #ffffff;
  border: none;
  padding: 0.35rem 0.7rem;
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.add-btn:hover:not(:disabled) {
  background: #1d4ed8;
}

.add-btn:disabled {
  background: #cbd5e1;
  cursor: not-allowed;
}

.empty-products {
  text-align: center;
  padding: 3rem;
  color: #64748b;
}

/* Right Section: Order Panel */
.order-panel {
  width: 420px;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  box-shadow: -2px 0 6px rgba(0, 0, 0, 0.05);
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #e2e8f0;
}

.order-title h2 {
  font-size: 1.15rem;
  font-weight: 700;
  color: #0f172a;
}

.item-count {
  font-size: 0.8rem;
  color: #64748b;
}

.clear-cart-btn {
  background: transparent;
  border: 1px solid #e2e8f0;
  padding: 0.3rem 0.6rem;
  border-radius: 6px;
  font-size: 0.8rem;
  color: #ef4444;
  cursor: pointer;
  transition: all 0.2s;
}

.clear-cart-btn:hover {
  background: #fee2e2;
  border-color: #fca5a5;
}

.cart-items-wrapper {
  flex: 1;
  overflow-y: auto;
  padding: 0.75rem 1rem;
}

.empty-cart {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #94a3b8;
  text-align: center;
  padding: 2rem 0;
}

.empty-cart-icon {
  font-size: 3rem;
  margin-bottom: 0.5rem;
  opacity: 0.4;
}

.cart-list {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.cart-item {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  background: #f8fafc;
  padding: 0.6rem 0.75rem;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.cart-item-icon {
  font-size: 1.5rem;
}

.cart-item-details {
  flex: 1;
  min-width: 0;
}

.cart-item-name {
  font-size: 0.85rem;
  font-weight: 600;
  color: #1e293b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cart-item-price {
  font-size: 0.75rem;
  color: #64748b;
}

.quantity-controls {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 0.15rem 0.3rem;
}

.qty-btn {
  background: transparent;
  border: none;
  font-weight: 700;
  width: 20px;
  height: 20px;
  cursor: pointer;
  color: #334155;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}

.qty-btn:hover:not(:disabled) {
  background: #f1f5f9;
}

.qty-btn:disabled {
  color: #cbd5e1;
  cursor: not-allowed;
}

.qty-num {
  font-size: 0.85rem;
  font-weight: 600;
  min-width: 18px;
  text-align: center;
}

.cart-item-total {
  font-size: 0.9rem;
  font-weight: 700;
  color: #0f172a;
  min-width: 50px;
  text-align: right;
}

.delete-item-btn {
  background: transparent;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  font-size: 0.9rem;
  padding: 0.2rem;
  border-radius: 4px;
}

.delete-item-btn:hover {
  color: #ef4444;
  background: #fee2e2;
}

/* Order Summary */
.order-summary-box {
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  padding: 0.85rem 1.25rem;
  font-size: 0.85rem;
}

.discount-selector {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.6rem;
}

.discount-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
}

.discount-pills {
  display: flex;
  gap: 0.3rem;
}

.disc-btn {
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  font-size: 0.75rem;
  cursor: pointer;
}

.disc-btn.active {
  background: #10b981;
  color: #ffffff;
  border-color: #10b981;
}

.summary-line {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.3rem;
  color: #475569;
}

.summary-line.discount {
  color: #10b981;
  font-weight: 600;
}

.summary-line.total-line {
  font-size: 1.15rem;
  font-weight: 800;
  color: #0f172a;
  margin-top: 0.4rem;
  padding-top: 0.4rem;
  border-top: 1px dashed #cbd5e1;
}

.total-price {
  color: #2563eb;
}

/* Payment Section */
.payment-section {
  padding: 1rem 1.25rem;
  border-top: 1px solid #e2e8f0;
  background: #ffffff;
}

.pay-title {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 0.4rem;
  text-transform: uppercase;
}

.payment-methods {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.pay-btn {
  padding: 0.5rem 0.25rem;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
}

.pay-btn.active {
  background: #1e293b;
  color: #ffffff;
  border-color: #1e293b;
}

.cash-inputs {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 0.6rem;
  margin-bottom: 0.75rem;
}

.cash-input-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.8rem;
  margin-bottom: 0.4rem;
}

.input-with-symbol {
  display: flex;
  align-items: center;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 0.25rem 0.5rem;
  width: 120px;
}

.input-with-symbol input {
  width: 100%;
  border: none;
  outline: none;
  font-weight: 700;
  text-align: right;
  font-size: 0.9rem;
}

.quick-cash-row {
  display: flex;
  gap: 0.3rem;
  margin-bottom: 0.4rem;
}

.qc-btn {
  flex: 1;
  padding: 0.25rem 0;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.qc-btn:hover {
  background: #e2e8f0;
}

.change-preview {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: #64748b;
  padding-top: 0.3rem;
  border-top: 1px dashed #cbd5e1;
}

.change-preview.has-change strong {
  color: #16a34a;
}

.checkout-error {
  background: #fee2e2;
  color: #dc2626;
  font-size: 0.8rem;
  padding: 0.5rem;
  border-radius: 6px;
  margin-bottom: 0.5rem;
}

.checkout-submit-btn {
  width: 100%;
  padding: 0.85rem;
  background: #16a34a;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s;
  box-shadow: 0 4px 6px -1px rgba(22, 163, 74, 0.2);
}

.checkout-submit-btn:hover:not(:disabled) {
  background: #15803d;
}

.checkout-submit-btn:disabled {
  background: #94a3b8;
  cursor: not-allowed;
  box-shadow: none;
}

@media (max-width: 900px) {
  .pos-register {
    flex-direction: column;
    height: auto;
  }
  .order-panel {
    width: 100%;
  }
}
</style>

