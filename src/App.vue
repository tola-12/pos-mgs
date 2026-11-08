<script setup lang="ts">
import Navbar from './components/Navbar.vue'
import PosRegister from './components/PosRegister.vue'
import ProductManagement from './components/ProductManagement.vue'
import SalesHistory from './components/SalesHistory.vue'
import AdminPanel from './components/AdminPanel.vue'
import ReceiptModal from './components/ReceiptModal.vue'
import { usePos } from './composables/usePos'

const { activeTab } = usePos()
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
  </div>
</template>

<style scoped>
.pos-app-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f8fafc;
  color: #1e293b;
}

.main-content {
  flex: 1;
}
</style>
