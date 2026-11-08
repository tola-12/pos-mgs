<script setup lang="ts">
import Navbar from './components/Navbar.vue'
import PosRegister from './components/PosRegister.vue'
import ProductManagement from './components/ProductManagement.vue'
import SalesHistory from './components/SalesHistory.vue'
import AdminPanel from './components/AdminPanel.vue'
import ReceiptModal from './components/ReceiptModal.vue'
import { usePos } from './composables/usePos'

const { activeTab, toasts, removeToast } = usePos()
</script>

<template>
  <div class="pos-app-root">
    <Navbar />

    <main class="main-content">
      <PosRegister v-if="activeTab === 'register'" />
      <ProductManagement v-else-if="activeTab === 'products'" />
      <SalesHistory v-else-if="activeTab === 'sales'" />
      <AdminPanel v-else-if="activeTab === 'admin'" />
    </main>

    <!-- Global Receipt Popup (for checkouts & history view) -->
    <ReceiptModal />

    <!-- Toast Notifications Feedback -->
    <div class="toast-container" aria-live="polite">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast-item"
        :class="toast.type"
      >
        <div class="toast-icon">
          <span v-if="toast.type === 'success'">✅</span>
          <span v-else-if="toast.type === 'warning'">⚠️</span>
          <span v-else-if="toast.type === 'error'">❌</span>
          <span v-else>ℹ️</span>
        </div>
        <div class="toast-content">
          <div class="toast-title">{{ toast.title }}</div>
          <div class="toast-message">{{ toast.message }}</div>
        </div>
        <button class="toast-close" @click="removeToast(toast.id)">✕</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pos-app-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg-app);
  color: var(--text-primary);
}

.main-content {
  flex: 1;
}
</style>
