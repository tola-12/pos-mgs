<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { usePos } from '../composables/usePos'

const { activeTab, totalCartItems, resetDemoData } = usePos()

const currentTime = ref('')

function updateClock() {
  const now = new Date()
  currentTime.value = now.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  }) + ' • ' + now.toLocaleTimeString()
}

let timer: number | null = null

onMounted(() => {
  updateClock()
  timer = window.setInterval(updateClock, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

function confirmReset() {
  if (confirm('Are you sure you want to reset all products, inventory, and order history to default demo state?')) {
    resetDemoData()
  }
}
</script>

<template>
  <header class="navbar">
    <div class="brand">
      <div class="logo-icon">🛍️</div>
      <div class="brand-text">
        <h1>QuickPOS</h1>
        <span class="sub-badge">Management System</span>
      </div>
    </div>

    <nav class="nav-links">
      <button
        class="nav-btn"
        :class="{ active: activeTab === 'register' }"
        @click="activeTab = 'register'"
      >
        <span class="btn-icon">🛒</span>
        <span>Register</span>
        <span v-if="totalCartItems > 0" class="cart-pill">{{ totalCartItems }}</span>
      </button>

      <button
        class="nav-btn"
        :class="{ active: activeTab === 'products' }"
        @click="activeTab = 'products'"
      >
        <span class="btn-icon">📦</span>
        <span>Inventory</span>
      </button>

      <button
        class="nav-btn"
        :class="{ active: activeTab === 'sales' }"
        @click="activeTab = 'sales'"
      >
        <span class="btn-icon">📊</span>
        <span>Sales & Receipts</span>
      </button>
    </nav>

    <div class="right-panel">
      <div class="clock-badge">
        <span class="clock-icon">🕒</span>
        <span>{{ currentTime }}</span>
      </div>
      <button class="reset-btn" title="Reset to default mock data" @click="confirmReset">
        <span>🔄 Reset Data</span>
      </button>
    </div>
  </header>
</template>

<style scoped>
.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #1e293b;
  color: #f8fafc;
  padding: 0.75rem 1.5rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 50;
  gap: 1rem;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.logo-icon {
  font-size: 1.8rem;
  background: #334155;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.brand-text h1 {
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.1;
  color: #fff;
}

.sub-badge {
  font-size: 0.75rem;
  color: #94a3b8;
  font-weight: 500;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: #0f172a;
  padding: 0.25rem;
  border-radius: 10px;
}

.nav-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  border: none;
  background: transparent;
  color: #94a3b8;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}

.nav-btn:hover {
  color: #f8fafc;
  background: #1e293b;
}

.nav-btn.active {
  background: #3b82f6;
  color: #ffffff;
  box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
}

.cart-pill {
  background: #ef4444;
  color: #ffffff;
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0.1rem 0.45rem;
  border-radius: 9999px;
  margin-left: 0.2rem;
}

.right-panel {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.clock-badge {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8rem;
  font-weight: 500;
  color: #cbd5e1;
  background: #334155;
  padding: 0.4rem 0.75rem;
  border-radius: 8px;
}

.reset-btn {
  background: #334155;
  border: 1px solid #475569;
  color: #e2e8f0;
  font-size: 0.8rem;
  font-weight: 500;
  padding: 0.4rem 0.75rem;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.reset-btn:hover {
  background: #475569;
  color: #fff;
}

@media (max-width: 860px) {
  .navbar {
    flex-direction: column;
    align-items: stretch;
  }
  .nav-links {
    justify-content: center;
  }
  .right-panel {
    justify-content: space-between;
  }
}
</style>

