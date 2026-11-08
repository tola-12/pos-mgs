<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePos } from '../composables/usePos'
import type { Product, PaymentMethod, OrderType } from '../types/pos'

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
  totalInKHR,
  totalCartItems,
  orderType,
  customerName,
  showDualCurrency,
  exchangeRate,
  formatUSD,
  formatKHR,
  formatDual,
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
const showQrModal = ref(false)

// Category visual icons map
const categoryIcons: Record<string, string> = {
  All: '✨',
  Beverages: '☕',
  Food: '🍔',
  Snacks: '🍟',
  Desserts: '🍰'
}

const filteredProducts = computed(() => {
  return products.value.filter((p) => {
    const matchCat = selectedCategory.value === 'All' || p.category === selectedCategory.value
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.value.toLowerCase())
    return matchCat && matchSearch
  })
})

function getCategoryCount(cat: string): number {
  if (cat === 'All') return products.value.length
  return products.value.filter((p) => p.category === cat).length
}

function handleAdd(prod: Product) {
  checkoutError.value = ''
  addToCart(prod)
}

function setQuickCash(amount: number) {
  cashReceived.value = amount
  checkoutError.value = ''
}

function setExactCash() {
  cashReceived.value = Math.ceil(total.value * 100) / 100
  checkoutError.value = ''
}

function setNextTenCash() {
  const rounded = Math.ceil(total.value / 10) * 10
  cashReceived.value = rounded > 0 ? rounded : 10
  checkoutError.value = ''
}

const changeAmount = computed(() => {
  if (typeof cashReceived.value !== 'number') return 0
  return Math.max(0, cashReceived.value - total.value)
})

const changeInKHR = computed(() => {
  return Math.round(changeAmount.value * exchangeRate.value)
})

function onCheckout() {
  checkoutError.value = ''

  if (cart.value.length === 0) {
    checkoutError.value = 'Please select products to add to cart first.'
    return
  }

  let paid = total.value
  if (paymentMethod.value === 'cash') {
    if (typeof cashReceived.value !== 'number' || cashReceived.value < total.value) {
      checkoutError.value = `Insufficient cash paid. Due amount is ${formatUSD(total.value)} (${formatKHR(total.value)})`
      return
    }
    paid = cashReceived.value
  }

  const result = completeCheckout(paymentMethod.value, paid)
  if (!result.success) {
    checkoutError.value = result.error || 'Checkout could not be processed.'
  } else {
    cashReceived.value = ''
    showQrModal.value = false
  }
}
</script>

<template>
  <div class="pos-workspace">
    <!-- Left Section: Catalog & Filter -->
    <section class="catalog-area">
      <!-- Search & Category Filters -->
      <div class="catalog-header">
        <div class="search-bar-wrap">
          <span class="search-lens">🔍</span>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search items by name or SKU..."
            class="search-input"
          />
          <button v-if="searchQuery" class="clear-search-btn" @click="searchQuery = ''">✕</button>
        </div>

        <div class="category-tabs">
          <button
            v-for="cat in categories"
            :key="cat"
            class="cat-tab-btn"
            :class="{ active: selectedCategory === cat }"
            @click="selectedCategory = cat"
          >
            <span class="cat-icon">{{ categoryIcons[cat] || '🏷️' }}</span>
            <span class="cat-text">{{ cat }}</span>
            <span class="cat-count">{{ getCategoryCount(cat) }}</span>
          </button>
        </div>
      </div>

      <!-- Products Grid -->
      <div class="products-scroll-area">
        <div v-if="filteredProducts.length > 0" class="products-grid">
          <div
            v-for="prod in filteredProducts"
            :key="prod.id"
            class="product-card"
            :class="{ 'out-of-stock': prod.stock <= 0 }"
            @click="prod.stock > 0 && handleAdd(prod)"
          >
            <div class="card-top-meta">
              <span class="sku-chip">{{ prod.sku }}</span>
              <span
                class="stock-indicator"
                :class="{
                  'plentiful': prod.stock > 10,
                  'low': prod.stock > 0 && prod.stock <= 10,
                  'out': prod.stock <= 0
                }"
              >
                <span class="stock-dot"></span>
                <span>{{ prod.stock > 0 ? `${prod.stock} in stock` : 'Out of stock' }}</span>
              </span>
            </div>

            <div class="product-icon-box">
              <span class="product-emoji">{{ prod.icon }}</span>
            </div>

            <div class="product-info">
              <h3 class="product-title">{{ prod.name }}</h3>
              <span class="product-cat-name">{{ prod.category }}</span>
            </div>

            <div class="product-pricing-row">
              <div class="price-stack">
                <span class="price-usd">{{ formatUSD(prod.price) }}</span>
                <span v-if="showDualCurrency" class="price-khr">{{ formatKHR(prod.price) }}</span>
              </div>
              <button
                class="quick-add-btn"
                :disabled="prod.stock <= 0"
                @click.stop="handleAdd(prod)"
              >
                <span>+ Add</span>
              </button>
            </div>
          </div>
        </div>

        <div v-else class="catalog-empty">
          <div class="empty-emoji">🔍</div>
          <h4>No products found</h4>
          <p>We couldn't find any products matching "{{ searchQuery }}".</p>
          <button class="btn-clear-filter" @click="searchQuery = ''; selectedCategory = 'All'">
            Show All Products
          </button>
        </div>
      </div>
    </section>

    <!-- Right Section: Order Checkout Terminal -->
    <aside class="order-terminal">
      <!-- Order Header -->
      <div class="terminal-header">
        <div class="terminal-title-row">
          <div class="terminal-title">
            <h2>Current Order</h2>
            <span class="order-item-count">{{ totalCartItems }} items</span>
          </div>
          <button
            v-if="cart.length > 0"
            class="btn-clear-order"
            title="Empty Cart"
            @click="clearCart"
          >
            🗑️ Clear
          </button>
        </div>

        <!-- Order Options: Dine-in / Takeout / Delivery -->
        <div class="order-meta-controls">
          <div class="order-type-chips">
            <button
              class="type-chip"
              :class="{ active: orderType === 'dine_in' }"
              @click="orderType = 'dine_in'"
            >
              🍽️ Dine-in
            </button>
            <button
              class="type-chip"
              :class="{ active: orderType === 'takeaway' }"
              @click="orderType = 'takeaway'"
            >
              🛍️ Takeout
            </button>
            <button
              class="type-chip"
              :class="{ active: orderType === 'delivery' }"
              @click="orderType = 'delivery'"
            >
              🛵 Delivery
            </button>
          </div>

          <div class="customer-input-wrap">
            <input
              v-model="customerName"
              type="text"
              placeholder="Customer name or Table # (optional)"
              class="customer-input"
            />
          </div>
        </div>
      </div>

      <!-- Cart Items List -->
      <div class="cart-items-container">
        <div v-if="cart.length === 0" class="empty-cart-state">
          <div class="empty-cart-illu">🛍️</div>
          <h3>Order is Empty</h3>
          <p>Tap products on the left catalog to add them to this sale.</p>
        </div>

        <div v-else class="cart-items-list">
          <div v-for="item in cart" :key="item.product.id" class="cart-line-card">
            <div class="cart-line-icon">{{ item.product.icon }}</div>

            <div class="cart-line-details">
              <div class="cart-line-name">{{ item.product.name }}</div>
              <div class="cart-line-sub">
                <span>{{ formatUSD(item.product.price) }}</span>
                <span v-if="showDualCurrency" class="sub-khr">({{ formatKHR(item.product.price) }})</span>
              </div>
            </div>

            <div class="qty-stepper">
              <button
                class="step-btn"
                title="Decrease"
                @click="updateQuantity(item.product.id, item.quantity - 1)"
              >
                -
              </button>
              <span class="step-value">{{ item.quantity }}</span>
              <button
                class="step-btn"
                title="Increase"
                :disabled="item.quantity >= item.product.stock"
                @click="updateQuantity(item.product.id, item.quantity + 1)"
              >
                +
              </button>
            </div>

            <div class="cart-line-total">
              <span class="line-usd">{{ formatUSD(item.product.price * item.quantity) }}</span>
            </div>

            <button
              class="line-remove-btn"
              title="Remove item"
              @click="removeFromCart(item.product.id)"
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      <!-- Order Calculations & Discounts -->
      <div class="order-pricing-summary">
        <!-- Discount Buttons -->
        <div class="discount-row">
          <span class="disc-label">Discount:</span>
          <div class="disc-group">
            <button
              v-for="d in [0, 0.05, 0.1, 0.15, 0.2]"
              :key="d"
              class="disc-pill"
              :class="{ active: discountRate === d }"
              @click="discountRate = d"
            >
              {{ d === 0 ? 'None' : `${d * 100}%` }}
            </button>
          </div>
        </div>

        <div class="calc-row">
          <span class="calc-label">Subtotal</span>
          <span class="calc-val">{{ formatUSD(subtotal) }}</span>
        </div>

        <div v-if="discountAmount > 0" class="calc-row discount-applied">
          <span class="calc-label">Discount ({{ (discountRate * 100).toFixed(0) }}%)</span>
          <span class="calc-val">-{{ formatUSD(discountAmount) }}</span>
        </div>

        <div class="calc-row">
          <span class="calc-label">VAT Tax ({{ (taxRate * 100).toFixed(0) }}%)</span>
          <span class="calc-val">{{ formatUSD(taxAmount) }}</span>
        </div>

        <div class="calc-row total-highlight">
          <div class="total-title-wrap">
            <span class="total-caption">Total Amount Due</span>
            <span v-if="showDualCurrency" class="total-khr-preview">{{ new Intl.NumberFormat('km-KH').format(totalInKHR) }} ៛</span>
          </div>
          <span class="total-usd-amount">{{ formatUSD(total) }}</span>
        </div>
      </div>

      <!-- Payment & Checkout Panel -->
      <div class="order-checkout-section">
        <!-- Payment Mode Selectors -->
        <div class="payment-tabs">
          <button
            class="pay-tab"
            :class="{ active: paymentMethod === 'cash' }"
            @click="paymentMethod = 'cash'"
          >
            <span class="pt-icon">💵</span>
            <span class="pt-label">Cash</span>
          </button>
          <button
            class="pay-tab"
            :class="{ active: paymentMethod === 'card' }"
            @click="paymentMethod = 'card'"
          >
            <span class="pt-icon">💳</span>
            <span class="pt-label">Card</span>
          </button>
          <button
            class="pay-tab"
            :class="{ active: paymentMethod === 'qr' }"
            @click="paymentMethod = 'qr'; showQrModal = true"
          >
            <span class="pt-icon">📱</span>
            <span class="pt-label">KHQR / ABA</span>
          </button>
        </div>

        <!-- Cash Calculations Box -->
        <div v-if="paymentMethod === 'cash'" class="cash-tender-card">
          <div class="tender-input-row">
            <label class="tender-label">Cash Received ($):</label>
            <div class="cash-input-box">
              <span class="curr-sign">$</span>
              <input
                v-model.number="cashReceived"
                type="number"
                step="0.5"
                min="0"
                placeholder="0.00"
                class="tender-input"
              />
            </div>
          </div>

          <!-- Quick Cash Chips -->
          <div class="quick-cash-chips">
            <button class="chip-btn" @click="setExactCash">Exact</button>
            <button class="chip-btn" @click="setNextTenCash">Next $10</button>
            <button class="chip-btn" @click="setQuickCash(10)">$10</button>
            <button class="chip-btn" @click="setQuickCash(20)">$20</button>
            <button class="chip-btn" @click="setQuickCash(50)">$50</button>
            <button class="chip-btn" @click="setQuickCash(100)">$100</button>
          </div>

          <!-- Live Change Calculator -->
          <div class="change-display-box" :class="{ 'positive-change': changeAmount > 0 }">
            <span class="change-label">Change to Return:</span>
            <div class="change-values">
              <span class="change-usd">{{ formatUSD(changeAmount) }}</span>
              <span v-if="showDualCurrency && changeAmount > 0" class="change-khr">({{ new Intl.NumberFormat('km-KH').format(changeInKHR) }} ៛)</span>
            </div>
          </div>
        </div>

        <!-- Checkout Error Banner -->
        <div v-if="checkoutError" class="checkout-error-banner">
          ⚠️ {{ checkoutError }}
        </div>

        <!-- Big Checkout Action Button -->
        <button
          class="btn-complete-checkout"
          :disabled="cart.length === 0"
          @click="onCheckout"
        >
          <span class="btn-check-icon">✓</span>
          <span class="btn-check-text">Complete Order • {{ formatUSD(total) }}</span>
        </button>
      </div>
    </aside>

    <!-- Simulated KHQR / Mobile Payment Modal -->
    <div v-if="showQrModal && paymentMethod === 'qr'" class="qr-modal-backdrop" @click.self="showQrModal = false">
      <div class="qr-card">
        <div class="qr-card-header">
          <div class="qr-brand-logo">KHQR</div>
          <button class="qr-close" @click="showQrModal = false">✕</button>
        </div>
        <div class="qr-merchant-info">
          <h3>QUICKPOS STORE</h3>
          <p class="qr-sub">Scan with Bakong, ABA, Wing or any Banking App</p>
        </div>
        <div class="qr-code-box">
          <div class="qr-illustration">
            <div class="qr-corner top-left"></div>
            <div class="qr-corner top-right"></div>
            <div class="qr-corner bottom-left"></div>
            <div class="qr-pixels">
              ■ ■ ■ ■ ■ ■ ■ ■ ■ ■<br/>
              ■ ▫ ▫ ▫ ▫ ▫ ▫ ▫ ▫ ■<br/>
              ■ ▫ ■ ■ ▫ ▫ ■ ■ ▫ ■<br/>
              ■ ▫ ▫ ▫ ■ ■ ▫ ▫ ▫ ■<br/>
              ■ ▫ ■ ■ ▫ ▫ ■ ■ ▫ ■<br/>
              ■ ▫ ▫ ▫ ▫ ▫ ▫ ▫ ▫ ■<br/>
              ■ ■ ■ ■ ■ ■ ■ ■ ■ ■
            </div>
            <div class="qr-center-badge">KHQR</div>
          </div>
        </div>
        <div class="qr-amount-box">
          <div class="qr-amount-usd">{{ formatUSD(total) }}</div>
          <div class="qr-amount-khr">{{ new Intl.NumberFormat('km-KH').format(totalInKHR) }} KHR</div>
        </div>
        <div class="qr-actions">
          <button class="btn-cancel-qr" @click="showQrModal = false">Cancel</button>
          <button class="btn-confirm-qr" @click="onCheckout">Simulate Customer Paid</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pos-workspace {
  display: flex;
  height: calc(100vh - 68px);
  background: var(--bg-app);
  overflow: hidden;
}

/* Left Section: Catalog Area */
.catalog-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-right: 1px solid var(--border-light);
}

.catalog-header {
  padding: 1rem 1.25rem 0.5rem 1.25rem;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-light);
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.search-bar-wrap {
  display: flex;
  align-items: center;
  background: var(--bg-subtle);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  padding: 0.6rem 0.9rem;
  transition: all 0.2s;
}

.search-bar-wrap:focus-within {
  border-color: var(--primary-500);
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
}

.search-lens {
  font-size: 1rem;
  margin-right: 0.6rem;
  opacity: 0.7;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 0.925rem;
  font-family: var(--font-sans);
  color: var(--text-primary);
  outline: none;
}

.clear-search-btn {
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 0 4px;
  font-size: 0.9rem;
}

.category-tabs {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  padding-bottom: 0.35rem;
}

.cat-tab-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  border-radius: 9999px;
  border: 1px solid var(--border-light);
  background: #ffffff;
  color: var(--text-secondary);
  font-size: 0.825rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.cat-tab-btn:hover {
  background: var(--bg-subtle);
  border-color: #cbd5e1;
}

.cat-tab-btn.active {
  background: var(--text-primary);
  color: #ffffff;
  border-color: var(--text-primary);
  box-shadow: var(--shadow-sm);
}

.cat-count {
  background: rgba(0, 0, 0, 0.06);
  padding: 0.1rem 0.4rem;
  border-radius: 9999px;
  font-size: 0.7rem;
}

.cat-tab-btn.active .cat-count {
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
}

/* Products Grid Area */
.products-scroll-area {
  flex: 1;
  overflow-y: auto;
  padding: 1.25rem;
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 1.15rem;
}

.product-card {
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  padding: 1rem;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: var(--shadow-sm);
  position: relative;
}

.product-card:hover {
  transform: translateY(-4px);
  border-color: var(--primary-500);
  box-shadow: 0 12px 20px -4px rgba(99, 102, 241, 0.12);
}

.product-card.out-of-stock {
  opacity: 0.6;
  cursor: not-allowed;
  filter: grayscale(0.6);
}

.card-top-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.7rem;
}

.sku-chip {
  font-family: var(--font-mono);
  color: var(--text-muted);
  font-weight: 600;
}

.stock-indicator {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-weight: 600;
  padding: 0.15rem 0.45rem;
  border-radius: 9999px;
}

.stock-indicator.plentiful {
  background: var(--success-50);
  color: var(--success-600);
}
.stock-indicator.low {
  background: var(--warning-50);
  color: var(--warning-600);
}
.stock-indicator.out {
  background: var(--danger-50);
  color: var(--danger-600);
}

.stock-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.product-icon-box {
  width: 68px;
  height: 68px;
  background: var(--bg-subtle);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0.85rem auto 0.5rem auto;
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.02);
}

.product-emoji {
  font-size: 2.5rem;
  user-select: none;
}

.product-info {
  flex: 1;
  text-align: center;
}

.product-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.3;
}

.product-cat-name {
  font-size: 0.75rem;
  color: var(--text-muted);
  display: block;
  margin-top: 2px;
}

.product-pricing-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 0.85rem;
  padding-top: 0.65rem;
  border-top: 1px solid var(--border-light);
}

.price-stack {
  display: flex;
  flex-direction: column;
}

.price-usd {
  font-size: 1.1rem;
  font-weight: 800;
  color: var(--primary-600);
  letter-spacing: -0.01em;
}

.price-khr {
  font-size: 0.725rem;
  color: var(--text-muted);
  font-weight: 600;
}

.quick-add-btn {
  background: var(--primary-50);
  color: var(--primary-600);
  border: 1px solid var(--primary-100);
  padding: 0.4rem 0.8rem;
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.quick-add-btn:hover:not(:disabled) {
  background: var(--primary-600);
  color: #ffffff;
  border-color: var(--primary-600);
  box-shadow: 0 4px 10px rgba(79, 70, 229, 0.3);
}

.quick-add-btn:disabled {
  background: var(--bg-subtle);
  color: var(--text-muted);
  border-color: var(--border-light);
  cursor: not-allowed;
}

.catalog-empty {
  text-align: center;
  padding: 4rem 1rem;
  color: var(--text-secondary);
}

.empty-emoji {
  font-size: 3rem;
  margin-bottom: 0.75rem;
  opacity: 0.5;
}

.btn-clear-filter {
  margin-top: 1rem;
  padding: 0.5rem 1rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-light);
  background: #ffffff;
  cursor: pointer;
  font-weight: 600;
}

/* Right Section: Order Terminal */
.order-terminal {
  width: 440px;
  background: var(--bg-surface);
  display: flex;
  flex-direction: column;
  box-shadow: -4px 0 15px rgba(15, 23, 42, 0.04);
}

.terminal-header {
  padding: 1rem 1.25rem 0.75rem 1.25rem;
  border-bottom: 1px solid var(--border-light);
}

.terminal-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.terminal-title h2 {
  font-size: 1.15rem;
  font-weight: 800;
  color: var(--text-primary);
}

.order-item-count {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--bg-subtle);
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  margin-left: 0.4rem;
}

.btn-clear-order {
  background: transparent;
  border: 1px solid #fee2e2;
  color: var(--danger-500);
  padding: 0.25rem 0.55rem;
  border-radius: var(--radius-sm);
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-clear-order:hover {
  background: var(--danger-50);
}

.order-meta-controls {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.order-type-chips {
  display: flex;
  gap: 0.35rem;
}

.type-chip {
  flex: 1;
  padding: 0.35rem 0.2rem;
  border: 1px solid var(--border-light);
  background: var(--bg-subtle);
  color: var(--text-secondary);
  border-radius: var(--radius-sm);
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  text-align: center;
  transition: all 0.2s;
}

.type-chip.active {
  background: var(--primary-50);
  color: var(--primary-600);
  border-color: var(--primary-100);
}

.customer-input {
  width: 100%;
  padding: 0.4rem 0.65rem;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  font-family: var(--font-sans);
  outline: none;
}

.customer-input:focus {
  border-color: var(--primary-500);
}

/* Cart Items Container */
.cart-items-container {
  flex: 1;
  overflow-y: auto;
  padding: 0.75rem 1rem;
}

.empty-cart-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 2.5rem 1rem;
  text-align: center;
  color: var(--text-muted);
}

.empty-cart-illu {
  font-size: 3.5rem;
  margin-bottom: 0.75rem;
  opacity: 0.3;
}

.empty-cart-state h3 {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--text-secondary);
}

.empty-cart-state p {
  font-size: 0.8rem;
  margin-top: 0.35rem;
  max-width: 220px;
}

.cart-items-list {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.cart-line-card {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.65rem 0.75rem;
  background: var(--bg-subtle);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  transition: all 0.15s;
}

.cart-line-card:hover {
  background: #ffffff;
  box-shadow: var(--shadow-sm);
}

.cart-line-icon {
  font-size: 1.5rem;
}

.cart-line-details {
  flex: 1;
  min-width: 0;
}

.cart-line-name {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cart-line-sub {
  font-size: 0.725rem;
  color: var(--text-muted);
}

.sub-khr {
  margin-left: 0.25rem;
}

.qty-stepper {
  display: flex;
  align-items: center;
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-sm);
  padding: 0.1rem;
}

.step-btn {
  width: 22px;
  height: 22px;
  background: transparent;
  border: none;
  font-weight: 800;
  cursor: pointer;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}

.step-btn:hover:not(:disabled) {
  background: var(--bg-subtle);
}

.step-btn:disabled {
  color: var(--text-muted);
  cursor: not-allowed;
}

.step-value {
  font-size: 0.85rem;
  font-weight: 700;
  min-width: 20px;
  text-align: center;
  font-family: var(--font-mono);
}

.cart-line-total {
  font-size: 0.925rem;
  font-weight: 800;
  color: var(--text-primary);
  min-width: 55px;
  text-align: right;
  font-family: var(--font-mono);
}

.line-remove-btn {
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 0.25rem;
  font-size: 0.85rem;
  border-radius: 4px;
}

.line-remove-btn:hover {
  color: var(--danger-500);
  background: var(--danger-50);
}

/* Order Pricing Summary */
.order-pricing-summary {
  background: var(--bg-subtle);
  border-top: 1px solid var(--border-light);
  padding: 0.85rem 1.25rem;
  font-size: 0.85rem;
}

.discount-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.65rem;
}

.disc-label {
  font-size: 0.775rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.disc-group {
  display: flex;
  gap: 0.25rem;
}

.disc-pill {
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  border: 1px solid var(--border-light);
  background: #ffffff;
  font-size: 0.725rem;
  font-weight: 600;
  cursor: pointer;
}

.disc-pill.active {
  background: var(--success-600);
  color: #ffffff;
  border-color: var(--success-600);
}

.calc-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.3rem;
  color: var(--text-secondary);
}

.discount-applied {
  color: var(--success-600);
  font-weight: 600;
}

.total-highlight {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-top: 0.6rem;
  padding-top: 0.6rem;
  border-top: 2px dashed #cbd5e1;
}

.total-caption {
  display: block;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.total-khr-preview {
  font-size: 0.85rem;
  font-weight: 800;
  color: var(--text-primary);
}

.total-usd-amount {
  font-size: 1.45rem;
  font-weight: 800;
  color: var(--primary-600);
  font-family: var(--font-mono);
}

/* Payment & Checkout */
.order-checkout-section {
  padding: 1rem 1.25rem;
  background: #ffffff;
  border-top: 1px solid var(--border-light);
}

.payment-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
  margin-bottom: 0.85rem;
}

.pay-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  padding: 0.5rem 0.2rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-light);
  background: var(--bg-subtle);
  color: var(--text-secondary);
  font-size: 0.775rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.pay-tab.active {
  background: var(--text-primary);
  color: #ffffff;
  border-color: var(--text-primary);
  box-shadow: var(--shadow-sm);
}

.pt-icon {
  font-size: 1.1rem;
}

.cash-tender-card {
  background: var(--bg-subtle);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  padding: 0.75rem;
  margin-bottom: 0.85rem;
}

.tender-input-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.tender-label {
  font-size: 0.775rem;
  font-weight: 700;
  color: var(--text-secondary);
}

.cash-input-box {
  display: flex;
  align-items: center;
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-sm);
  padding: 0.25rem 0.6rem;
  width: 130px;
}

.cash-input-box:focus-within {
  border-color: var(--primary-500);
}

.curr-sign {
  font-weight: 700;
  color: var(--text-muted);
  margin-right: 0.25rem;
}

.tender-input {
  width: 100%;
  border: none;
  outline: none;
  font-family: var(--font-mono);
  font-weight: 800;
  font-size: 0.95rem;
  text-align: right;
}

.quick-cash-chips {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.35rem;
  margin-bottom: 0.65rem;
}

.chip-btn {
  padding: 0.3rem 0;
  border: 1px solid var(--border-light);
  background: #ffffff;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
}

.chip-btn:hover {
  background: var(--bg-muted);
}

.change-display-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0.65rem;
  border-radius: var(--radius-sm);
  background: #ffffff;
  border: 1px dashed var(--border-light);
  font-size: 0.825rem;
}

.change-display-box.positive-change {
  background: var(--success-50);
  border-color: var(--success-500);
}

.change-usd {
  font-size: 1.05rem;
  font-weight: 800;
  font-family: var(--font-mono);
  color: var(--success-600);
}

.change-khr {
  font-size: 0.75rem;
  color: var(--success-600);
  margin-left: 0.35rem;
}

.checkout-error-banner {
  background: var(--danger-50);
  border: 1px solid #fecdd3;
  color: var(--danger-600);
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-sm);
  margin-bottom: 0.75rem;
}

.btn-complete-checkout {
  width: 100%;
  padding: 0.9rem;
  background: linear-gradient(135deg, #059669, #10b981);
  color: #ffffff;
  border: none;
  border-radius: var(--radius-md);
  font-size: 1rem;
  font-weight: 800;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.btn-complete-checkout:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(16, 185, 129, 0.45);
}

.btn-complete-checkout:disabled {
  background: #cbd5e1;
  color: #94a3b8;
  cursor: not-allowed;
  box-shadow: none;
}

/* KHQR Simulated Modal */
.qr-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  animation: fadeIn 0.2s;
}

.qr-card {
  background: #ffffff;
  border-radius: var(--radius-xl);
  padding: 1.75rem;
  width: 90%;
  max-width: 360px;
  text-align: center;
  box-shadow: var(--shadow-xl);
  animation: slideInUp 0.2s;
}

.qr-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.qr-brand-logo {
  font-weight: 900;
  letter-spacing: 0.1em;
  color: #dc2626;
  font-size: 1.1rem;
  border: 2px solid #dc2626;
  padding: 0.15rem 0.5rem;
  border-radius: 6px;
}

.qr-close {
  background: var(--bg-subtle);
  border: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  cursor: pointer;
}

.qr-merchant-info {
  margin: 1rem 0;
}

.qr-merchant-info h3 {
  font-size: 1.1rem;
  font-weight: 800;
}

.qr-sub {
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-top: 0.25rem;
}

.qr-code-box {
  background: #f8fafc;
  padding: 1.5rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-light);
  display: inline-block;
  margin-bottom: 1rem;
}

.qr-illustration {
  position: relative;
  font-family: var(--font-mono);
  font-size: 1.1rem;
  line-height: 1;
  color: #0f172a;
}

.qr-center-badge {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: #dc2626;
  color: #fff;
  font-size: 0.65rem;
  font-weight: 900;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
}

.qr-amount-box {
  margin-bottom: 1.25rem;
}

.qr-amount-usd {
  font-size: 1.6rem;
  font-weight: 800;
  color: var(--primary-600);
  font-family: var(--font-mono);
}

.qr-amount-khr {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--text-secondary);
}

.qr-actions {
  display: flex;
  gap: 0.5rem;
}

.btn-cancel-qr {
  flex: 1;
  padding: 0.7rem;
  background: var(--bg-subtle);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  font-weight: 600;
  cursor: pointer;
}

.btn-confirm-qr {
  flex: 2;
  padding: 0.7rem;
  background: var(--success-600);
  color: #ffffff;
  border: none;
  border-radius: var(--radius-md);
  font-weight: 700;
  cursor: pointer;
}

@media (max-width: 1024px) {
  .pos-workspace {
    flex-direction: column;
    height: auto;
  }
  .order-terminal {
    width: 100%;
  }
}
</style>
