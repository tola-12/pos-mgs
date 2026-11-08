<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { usePos } from '../composables/usePos'

const { activeTab, totalCartItems, showDualCurrency, exchangeRate, storeSettings, currentCashier, resetDemoData, orders } = usePos()

const currentTime = ref('')
const currentDate = ref('')
const showResetConfirm = ref(false)

function updateClock() {
  const now = new Date()
  currentDate.value = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  })
  currentTime.value = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

let timer: number | null = null

onMounted(() => {
  updateClock()
  timer = window.setInterval(updateClock, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

function handleReset() {
  resetDemoData()
  showResetConfirm.value = false
}
</script>

<template>
  <header class="top-navbar">
    <!-- Brand / Store Info -->
    <div class="nav-left">
      <div class="brand-logo">
        <span class="logo-emoji">🛍️</span>
      </div>
      <div class="brand-info">
        <div class="title-row">
          <span class="brand-name">QuickPOS</span>
          <span class="pro-tag">PRO</span>
        </div>
        <div class="status-indicator">
          <span class="status-dot"></span>
          <span class="status-text">Station 01 • Shift Open</span>
        </div>
      </div>
    </div>

    <!-- Center Navigation Tabs -->
    <nav class="nav-center">
      <div class="tab-pill-container">
        <button
          class="nav-tab-btn"
          :class="{ active: activeTab === 'register' }"
          @click="activeTab = 'register'"
        >
          <span class="tab-icon">🛒</span>
          <span class="tab-label">Register</span>
          <span v-if="totalCartItems > 0" class="cart-badge">{{ totalCartItems }}</span>
        </button>

        <button
          class="nav-tab-btn"
          :class="{ active: activeTab === 'products' }"
          @click="activeTab = 'products'"
        >
          <span class="tab-icon">📦</span>
          <span class="tab-label">Inventory</span>
        </button>

        <button
          class="nav-tab-btn"
          :class="{ active: activeTab === 'sales' }"
          @click="activeTab = 'sales'"
        >
          <span class="tab-icon">📊</span>
          <span class="tab-label">Sales & History</span>
          <span v-if="orders.length > 0" class="orders-count-badge">{{ orders.length }}</span>
        </button>

        <button
          class="nav-tab-btn"
          :class="{ active: activeTab === 'admin' }"
          @click="activeTab = 'admin'"
        >
          <span class="tab-icon">⚙️</span>
          <span class="tab-label">Admin</span>
        </button>
      </div>
    </nav>

    <!-- Right Controls -->
    <div class="nav-right">
      <!-- Active Cashier Pill -->
      <div class="cashier-pill" :title="'Logged in as ' + currentCashier.name + ' (' + currentCashier.role + ')'">
        <span class="cashier-avatar">👤</span>
        <span class="cashier-name">{{ currentCashier.name.split(' ')[0] }}</span>
        <span class="cashier-role-tag">{{ currentCashier.role }}</span>
      </div>

      <!-- Currency Switcher -->
      <button
        class="currency-toggle-btn"
        :title="showDualCurrency ? 'Dual Currency ($ & ៛) Active' : 'USD Only Active'"
        @click="showDualCurrency = !showDualCurrency"
      >
        <span class="curr-icon">💱</span>
        <span class="curr-label">{{ showDualCurrency ? '$ / ៛ (4,100)' : '$ USD' }}</span>
      </button>

      <!-- Live Clock & Date -->
      <div class="clock-display">
        <div class="clock-time">{{ currentTime }}</div>
        <div class="clock-date">{{ currentDate }}</div>
      </div>

      <!-- Quick Reset Button -->
      <button
        class="reset-demo-btn"
        title="Reset mock data to initial demo state"
        @click="showResetConfirm = true"
      >
        <span class="reset-icon">🔄</span>
        <span class="reset-text">Reset Demo</span>
      </button>
    </div>

    <!-- Custom Reset Confirmation Modal -->
    <div v-if="showResetConfirm" class="reset-modal-backdrop" @click.self="showResetConfirm = false">
      <div class="reset-modal-card">
        <div class="reset-modal-icon">⚠️</div>
        <h3>Reset POS Demo Data?</h3>
        <p>This will restore original mock products, clear current cart items, and reset all orders history.</p>
        <div class="reset-modal-actions">
          <button class="btn-cancel" @click="showResetConfirm = false">Cancel</button>
          <button class="btn-confirm-reset" @click="handleReset">Yes, Reset All</button>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.top-navbar {
  height: 68px;
  background: #0f172a;
  color: #f8fafc;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
  box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.25);
  position: sticky;
  top: 0;
  z-index: 50;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

/* Left Brand */
.nav-left {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  min-width: 220px;
}

.brand-logo {
  width: 44px;
  height: 44px;
  background: linear-gradient(135deg, #4f46e5, #06b6d4);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.35);
  transition: transform 0.2s;
}

.brand-logo:hover {
  transform: scale(1.05);
}

.logo-emoji {
  font-size: 1.5rem;
}

.brand-info {
  display: flex;
  flex-direction: column;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.brand-name {
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #ffffff;
}

.pro-tag {
  background: linear-gradient(135deg, #10b981, #059669);
  color: #ffffff;
  font-size: 0.65rem;
  font-weight: 800;
  padding: 0.15rem 0.4rem;
  border-radius: 4px;
  letter-spacing: 0.05em;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin-top: 2px;
}

.status-dot {
  width: 7px;
  height: 7px;
  background: #10b981;
  border-radius: 50%;
  box-shadow: 0 0 8px #10b981;
  animation: pulseDot 2s infinite;
}

@keyframes pulseDot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(0.9); }
}

.status-text {
  font-size: 0.725rem;
  color: #94a3b8;
  font-weight: 500;
}

/* Center Tabs */
.nav-center {
  flex: 1;
  display: flex;
  justify-content: center;
}

.tab-pill-container {
  display: flex;
  background: #1e293b;
  padding: 4px;
  border-radius: 12px;
  gap: 4px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.nav-tab-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1.15rem;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: #94a3b8;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
}

.nav-tab-btn:hover {
  color: #f1f5f9;
  background: rgba(255, 255, 255, 0.04);
}

.nav-tab-btn.active {
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(79, 70, 229, 0.4);
}

.tab-icon {
  font-size: 1.1rem;
}

.cart-badge {
  background: #f43f5e;
  color: #ffffff;
  font-size: 0.7rem;
  font-weight: 800;
  padding: 0.1rem 0.45rem;
  border-radius: 9999px;
  box-shadow: 0 2px 5px rgba(244, 63, 94, 0.4);
  animation: pop 0.2s;
}

.orders-count-badge {
  background: #334155;
  color: #cbd5e1;
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0.1rem 0.45rem;
  border-radius: 9999px;
}

.nav-tab-btn.active .orders-count-badge {
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
}

/* Right Controls */
.nav-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 260px;
  justify-content: flex-end;
}

.cashier-pill {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  background: #1e293b;
  border: 1px solid #334155;
  padding: 0.35rem 0.65rem;
  border-radius: 9px;
  font-size: 0.775rem;
  cursor: default;
}

.cashier-avatar {
  font-size: 0.85rem;
}

.cashier-name {
  font-weight: 700;
  color: #f1f5f9;
}

.cashier-role-tag {
  background: rgba(99, 102, 241, 0.2);
  color: #818cf8;
  font-size: 0.65rem;
  font-weight: 800;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
}

.currency-toggle-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  background: #1e293b;
  border: 1px solid #334155;
  color: #e2e8f0;
  padding: 0.45rem 0.85rem;
  border-radius: 9px;
  font-size: 0.775rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.currency-toggle-btn:hover {
  background: #334155;
  border-color: #475569;
}

.curr-icon {
  font-size: 0.95rem;
}

.clock-display {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  background: #1e293b;
  padding: 0.35rem 0.75rem;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.clock-time {
  font-family: var(--font-mono);
  font-size: 0.85rem;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.02em;
}

.clock-date {
  font-size: 0.675rem;
  color: #94a3b8;
  font-weight: 500;
}

.reset-demo-btn {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #fca5a5;
  padding: 0.45rem 0.85rem;
  border-radius: 9px;
  font-size: 0.775rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.reset-demo-btn:hover {
  background: rgba(239, 68, 68, 0.25);
  color: #fee2e2;
}

/* Reset Modal */
.reset-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.2s ease;
}

.reset-modal-card {
  background: #ffffff;
  color: #0f172a;
  width: 90%;
  max-width: 400px;
  padding: 1.75rem;
  border-radius: 16px;
  text-align: center;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3);
  animation: slideInUp 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.reset-modal-icon {
  font-size: 2.5rem;
  margin-bottom: 0.5rem;
}

.reset-modal-card h3 {
  font-size: 1.2rem;
  font-weight: 700;
  color: #0f172a;
}

.reset-modal-card p {
  font-size: 0.875rem;
  color: #64748b;
  margin: 0.6rem 0 1.5rem 0;
  line-height: 1.4;
}

.reset-modal-actions {
  display: flex;
  gap: 0.75rem;
}

.btn-cancel {
  flex: 1;
  padding: 0.65rem;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #475569;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
}

.btn-confirm-reset {
  flex: 1;
  padding: 0.65rem;
  background: #ef4444;
  border: none;
  color: #ffffff;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-confirm-reset:hover {
  background: #dc2626;
}

@media (max-width: 1024px) {
  .top-navbar {
    height: auto;
    padding: 0.75rem 1rem;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  .nav-center {
    order: 3;
    width: 100%;
  }
  .tab-pill-container {
    width: 100%;
    justify-content: space-around;
  }
}
</style>
