<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePos } from '../composables/usePos'
import type { Product } from '../types/pos'

const { products, addProduct, updateProduct, deleteProduct } = usePos()

const search = ref('')
const categoryFilter = ref('All')

// Stats
const totalProducts = computed(() => products.value.length)
const totalStock = computed(() => products.value.reduce((sum, p) => sum + p.stock, 0))
const lowStockCount = computed(() => products.value.filter((p) => p.stock > 0 && p.stock <= 10).length)
const outOfStockCount = computed(() => products.value.filter((p) => p.stock <= 0).length)

const categories = computed(() => {
  const set = new Set(products.value.map((p) => p.category))
  return ['All', ...Array.from(set)]
})

const filteredProducts = computed(() => {
  return products.value.filter((p) => {
    const matchCat = categoryFilter.value === 'All' || p.category === categoryFilter.value
    const matchSearch =
      p.name.toLowerCase().includes(search.value.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.value.toLowerCase())
    return matchCat && matchSearch
  })
})

// Modal State
const isModalOpen = ref(false)
const isEditing = ref(false)
const formId = ref('')
const formName = ref('')
const formSku = ref('')
const formCategory = ref('Beverages')
const formPrice = ref<number | ''>(0)
const formStock = ref<number | ''>(0)
const formIcon = ref('📦')

const commonIcons = ['☕', '🧋', '🍵', '🍊', '🍔', '🌯', '🍕', '🥪', '🍟', '🧀', '🍰', '🍫', '🍨', '🥤', '🍩', '🥗', '📦']

function openAddModal() {
  isEditing.value = false
  formId.value = ''
  formName.value = ''
  formSku.value = `PRD-${Math.floor(100 + Math.random() * 900)}`
  formCategory.value = 'Beverages'
  formPrice.value = 3.5
  formStock.value = 20
  formIcon.value = '☕'
  isModalOpen.value = true
}

function openEditModal(prod: Product) {
  isEditing.value = true
  formId.value = prod.id
  formName.value = prod.name
  formSku.value = prod.sku
  formCategory.value = prod.category
  formPrice.value = prod.price
  formStock.value = prod.stock
  formIcon.value = prod.icon
  isModalOpen.value = true
}

function closeModal() {
  isModalOpen.value = false
}

function handleSave() {
  if (!formName.value || formPrice.value === '' || formStock.value === '') {
    alert('Please fill out all required fields.')
    return
  }

  if (isEditing.value) {
    updateProduct({
      id: formId.value,
      name: formName.value,
      sku: formSku.value || 'SKU-000',
      category: formCategory.value,
      price: Number(formPrice.value),
      stock: Number(formStock.value),
      icon: formIcon.value || '📦'
    })
  } else {
    addProduct({
      name: formName.value,
      sku: formSku.value || 'SKU-000',
      category: formCategory.value,
      price: Number(formPrice.value),
      stock: Number(formStock.value),
      icon: formIcon.value || '📦'
    })
  }
  closeModal()
}

function handleDelete(prod: Product) {
  if (confirm(`Are you sure you want to delete "${prod.name}"?`)) {
    deleteProduct(prod.id)
  }
}

function adjustStock(prod: Product, delta: number) {
  const newStock = Math.max(0, prod.stock + delta)
  updateProduct({
    ...prod,
    stock: newStock
  })
}

function formatPrice(val: number): string {
  return '$' + val.toFixed(2)
}
</script>

<template>
  <div class="product-mgmt">
    <!-- Top KPI Bar -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-icon blue">📦</div>
        <div class="kpi-info">
          <span class="kpi-label">Total Products</span>
          <span class="kpi-value">{{ totalProducts }}</span>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon green">🔢</div>
        <div class="kpi-info">
          <span class="kpi-label">Total Inventory Units</span>
          <span class="kpi-value">{{ totalStock }}</span>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon orange">⚠️</div>
        <div class="kpi-info">
          <span class="kpi-label">Low Stock (≤10)</span>
          <span class="kpi-value">{{ lowStockCount }}</span>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon red">🚫</div>
        <div class="kpi-info">
          <span class="kpi-label">Out of Stock</span>
          <span class="kpi-value">{{ outOfStockCount }}</span>
        </div>
      </div>
    </div>

    <!-- Management Controls -->
    <div class="mgmt-toolbar">
      <div class="left-tools">
        <div class="search-input-wrap">
          <span class="search-icon">🔍</span>
          <input v-model="search" type="text" placeholder="Filter by product name or SKU..." />
        </div>
        <select v-model="categoryFilter" class="category-select">
          <option v-for="c in categories" :key="c" :value="c">Category: {{ c }}</option>
        </select>
      </div>

      <button class="add-product-btn" @click="openAddModal">
        <span>+ Add New Product</span>
      </button>
    </div>

    <!-- Products Table -->
    <div class="table-container">
      <table class="products-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>SKU</th>
            <th>Category</th>
            <th>Price</th>
            <th>Stock Level</th>
            <th>Status</th>
            <th class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="prod in filteredProducts" :key="prod.id">
            <td class="col-item-name">
              <span class="item-emoji">{{ prod.icon }}</span>
              <strong>{{ prod.name }}</strong>
            </td>
            <td><code>{{ prod.sku }}</code></td>
            <td>
              <span class="category-badge">{{ prod.category }}</span>
            </td>
            <td>
              <strong class="price-text">{{ formatPrice(prod.price) }}</strong>
            </td>
            <td>
              <div class="stock-adjuster">
                <button class="mini-btn" @click="adjustStock(prod, -1)">-</button>
                <span class="stock-num">{{ prod.stock }}</span>
                <button class="mini-btn" @click="adjustStock(prod, 1)">+</button>
              </div>
            </td>
            <td>
              <span
                class="status-pill"
                :class="{
                  'status-ok': prod.stock > 10,
                  'status-low': prod.stock > 0 && prod.stock <= 10,
                  'status-out': prod.stock <= 0
                }"
              >
                {{ prod.stock > 10 ? 'Available' : prod.stock > 0 ? 'Low Stock' : 'Out of Stock' }}
              </span>
            </td>
            <td class="text-right">
              <div class="actions-cell">
                <button class="btn-icon-action edit" title="Edit" @click="openEditModal(prod)">
                  ✏️ Edit
                </button>
                <button class="btn-icon-action delete" title="Delete" @click="handleDelete(prod)">
                  🗑️
                </button>
              </div>
            </td>
          </tr>

          <tr v-if="filteredProducts.length === 0">
            <td colspan="7" class="empty-state">
              No products found matching the criteria.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal Form -->
    <div v-if="isModalOpen" class="modal-overlay" @click.self="closeModal">
      <div class="modal-box">
        <div class="modal-header">
          <h3>{{ isEditing ? 'Edit Product' : 'Add New Product' }}</h3>
          <button class="close-btn" @click="closeModal">✕</button>
        </div>

        <div class="modal-body">
          <div class="form-group">
            <label>Icon Emoji</label>
            <div class="icon-selector">
              <span
                v-for="emoji in commonIcons"
                :key="emoji"
                class="emoji-option"
                :class="{ selected: formIcon === emoji }"
                @click="formIcon = emoji"
              >
                {{ emoji }}
              </span>
            </div>
          </div>

          <div class="form-group">
            <label>Product Name *</label>
            <input v-model="formName" type="text" placeholder="e.g. Vanilla Ice Cream" required />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>SKU / Barcode Code</label>
              <input v-model="formSku" type="text" placeholder="e.g. DS-005" />
            </div>
            <div class="form-group">
              <label>Category</label>
              <input v-model="formCategory" list="cat-suggestions" placeholder="Category" />
              <datalist id="cat-suggestions">
                <option value="Beverages" />
                <option value="Food" />
                <option value="Snacks" />
                <option value="Desserts" />
              </datalist>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Unit Price ($) *</label>
              <input v-model.number="formPrice" type="number" step="0.25" min="0" required />
            </div>
            <div class="form-group">
              <label>Initial Stock (Units) *</label>
              <input v-model.number="formStock" type="number" min="0" required />
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn-cancel" @click="closeModal">Cancel</button>
          <button class="btn-save" @click="handleSave">
            {{ isEditing ? 'Save Changes' : 'Create Product' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.product-mgmt {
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

.kpi-icon.blue {
  background: #eff6ff;
}
.kpi-icon.green {
  background: #f0fdf4;
}
.kpi-icon.orange {
  background: #fffbeb;
}
.kpi-icon.red {
  background: #fef2f2;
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

/* Toolbar */
.mgmt-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}

.left-tools {
  display: flex;
  gap: 0.75rem;
  flex: 1;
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

.category-select {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  outline: none;
  cursor: pointer;
}

.add-product-btn {
  background: #2563eb;
  color: #ffffff;
  border: none;
  padding: 0.6rem 1.2rem;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.9rem;
  cursor: pointer;
  transition: background 0.2s;
  box-shadow: 0 2px 4px rgba(37, 99, 235, 0.2);
}

.add-product-btn:hover {
  background: #1d4ed8;
}

/* Table */
.table-container {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.products-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.9rem;
}

.products-table th {
  background: #f8fafc;
  padding: 0.85rem 1rem;
  font-weight: 600;
  color: #475569;
  border-bottom: 1px solid #e2e8f0;
}

.products-table td {
  padding: 0.85rem 1rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
}

.col-item-name {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.item-emoji {
  font-size: 1.4rem;
}

.category-badge {
  background: #f1f5f9;
  padding: 0.2rem 0.5rem;
  border-radius: 6px;
  font-size: 0.8rem;
  color: #475569;
}

.price-text {
  color: #2563eb;
}

.stock-adjuster {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.mini-btn {
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-weight: 700;
}

.mini-btn:hover {
  background: #e2e8f0;
}

.stock-num {
  font-weight: 600;
  min-width: 25px;
  text-align: center;
}

.status-pill {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
}

.status-ok {
  background: #dcfce7;
  color: #15803d;
}
.status-low {
  background: #fef3c7;
  color: #b45309;
}
.status-out {
  background: #fee2e2;
  color: #b91c1c;
}

.text-right {
  text-align: right;
}

.actions-cell {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.btn-icon-action {
  padding: 0.35rem 0.65rem;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-icon-action.edit:hover {
  background: #eff6ff;
  border-color: #93c5fd;
  color: #1d4ed8;
}

.btn-icon-action.delete:hover {
  background: #fee2e2;
  border-color: #fca5a5;
  color: #b91c1c;
}

.empty-state {
  text-align: center;
  color: #94a3b8;
  padding: 2.5rem;
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 1rem;
}

.modal-box {
  background: #ffffff;
  border-radius: 16px;
  width: 100%;
  max-width: 480px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid #e2e8f0;
}

.modal-header h3 {
  font-size: 1.15rem;
  font-weight: 700;
  color: #0f172a;
}

.close-btn {
  background: transparent;
  border: none;
  font-size: 1.1rem;
  color: #94a3b8;
  cursor: pointer;
}

.modal-body {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  flex: 1;
}

.form-group label {
  font-size: 0.8rem;
  font-weight: 600;
  color: #475569;
}

.form-group input {
  padding: 0.6rem 0.8rem;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.9rem;
  outline: none;
}

.form-group input:focus {
  border-color: #3b82f6;
}

.form-row {
  display: flex;
  gap: 1rem;
}

.icon-selector {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
  background: #f8fafc;
  padding: 0.5rem;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.emoji-option {
  font-size: 1.3rem;
  cursor: pointer;
  padding: 0.2rem 0.4rem;
  border-radius: 6px;
  transition: transform 0.1s;
}

.emoji-option:hover {
  transform: scale(1.2);
}

.emoji-option.selected {
  background: #dbeafe;
  outline: 2px solid #3b82f6;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
}

.btn-cancel {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  padding: 0.55rem 1rem;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
}

.btn-save {
  background: #2563eb;
  color: #ffffff;
  border: none;
  padding: 0.55rem 1.25rem;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
}

.btn-save:hover {
  background: #1d4ed8;
}
</style>

