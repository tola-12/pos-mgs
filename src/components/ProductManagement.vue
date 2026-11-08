<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePos } from '../composables/usePos'
import type { Product } from '../types/pos'

const { products, showDualCurrency, formatUSD, formatKHR, addProduct, updateProduct, deleteProduct, showToast } = usePos()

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
const formIcon = ref('☕')

const commonIcons = [
  '☕', '🧋', '🍵', '🍊', '🥤', '🧃',
  '🍔', '🌯', '🍕', '🥪', '🌭', '🍟',
  '🧀', '🍰', '🍫', '🍨', '🍩', '🥗', '📦'
]

function openAddModal() {
  isEditing.value = false
  formId.value = ''
  formName.value = ''
  formSku.value = `PRD-${Math.floor(100 + Math.random() * 900)}`
  formCategory.value = 'Beverages'
  formPrice.value = 3.5
  formStock.value = 25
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
    showToast('Missing Fields', 'Please complete all required fields.', 'warning')
    return
  }

  if (isEditing.value) {
    updateProduct({
      id: formId.value,
      name: formName.value.trim(),
      sku: formSku.value.trim() || 'SKU-000',
      category: formCategory.value,
      price: Number(formPrice.value),
      stock: Math.max(0, Number(formStock.value)),
      icon: formIcon.value || '📦'
    })
  } else {
    addProduct({
      name: formName.value.trim(),
      sku: formSku.value.trim() || 'SKU-000',
      category: formCategory.value,
      price: Number(formPrice.value),
      stock: Math.max(0, Number(formStock.value)),
      icon: formIcon.value || '📦'
    })
  }
  closeModal()
}

function handleDelete(prod: Product) {
  if (confirm(`Are you sure you want to delete "${prod.name}" from your catalog?`)) {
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
</script>

<template>
  <div class="inventory-view">
    <!-- Top KPI Highlights -->
    <div class="kpi-banner">
      <div class="kpi-box">
        <div class="kpi-icon-wrap indigo">📦</div>
        <div class="kpi-content">
          <span class="kpi-title">Catalog Items</span>
          <span class="kpi-metric">{{ totalProducts }}</span>
        </div>
      </div>

      <div class="kpi-box">
        <div class="kpi-icon-wrap emerald">🔢</div>
        <div class="kpi-content">
          <span class="kpi-title">Total Units in Stock</span>
          <span class="kpi-metric">{{ totalStock }}</span>
        </div>
      </div>

      <div class="kpi-box" :class="{ 'has-warning': lowStockCount > 0 }">
        <div class="kpi-icon-wrap amber">⚠️</div>
        <div class="kpi-content">
          <span class="kpi-title">Low Stock Alert (≤10)</span>
          <span class="kpi-metric" :class="{ 'text-amber': lowStockCount > 0 }">{{ lowStockCount }}</span>
        </div>
      </div>

      <div class="kpi-box" :class="{ 'has-danger': outOfStockCount > 0 }">
        <div class="kpi-icon-wrap rose">🚫</div>
        <div class="kpi-content">
          <span class="kpi-title">Out of Stock</span>
          <span class="kpi-metric" :class="{ 'text-rose': outOfStockCount > 0 }">{{ outOfStockCount }}</span>
        </div>
      </div>
    </div>

    <!-- Management Controls Bar -->
    <div class="inventory-toolbar">
      <div class="toolbar-search-filter">
        <div class="search-box-input">
          <span class="search-ico">🔍</span>
          <input
            v-model="search"
            type="text"
            placeholder="Search by product name or SKU..."
            class="input-clean"
          />
          <button v-if="search" class="clear-btn" @click="search = ''">✕</button>
        </div>

        <select v-model="categoryFilter" class="category-dropdown">
          <option v-for="c in categories" :key="c" :value="c">Category: {{ c }}</option>
        </select>
      </div>

      <button class="btn-create-product" @click="openAddModal">
        <span class="plus-icon">+</span>
        <span>Add New Product</span>
      </button>
    </div>

    <!-- Inventory Data Table -->
    <div class="table-card">
      <table class="inventory-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>SKU</th>
            <th>Category</th>
            <th>Unit Price</th>
            <th>Inventory Level</th>
            <th>Status</th>
            <th class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="prod in filteredProducts" :key="prod.id">
            <td class="cell-product-name">
              <span class="table-emoji-box">{{ prod.icon }}</span>
              <div class="product-name-column">
                <strong class="p-title">{{ prod.name }}</strong>
                <span class="p-category-sub">{{ prod.category }}</span>
              </div>
            </td>
            <td>
              <code class="sku-badge">{{ prod.sku }}</code>
            </td>
            <td>
              <span class="cat-pill-tag">{{ prod.category }}</span>
            </td>
            <td>
              <div class="price-cell-stack">
                <span class="p-usd">{{ formatUSD(prod.price) }}</span>
                <span v-if="showDualCurrency" class="p-khr">{{ formatKHR(prod.price) }}</span>
              </div>
            </td>
            <td>
              <div class="stock-stepper-control">
                <button class="step-btn" title="Deduct 5" @click="adjustStock(prod, -5)">-5</button>
                <button class="step-btn" title="Deduct 1" @click="adjustStock(prod, -1)">-1</button>
                <span class="stock-value-display">{{ prod.stock }}</span>
                <button class="step-btn" title="Add 1" @click="adjustStock(prod, 1)">+1</button>
                <button class="step-btn" title="Add 5" @click="adjustStock(prod, 5)">+5</button>
              </div>
            </td>
            <td>
              <span
                class="status-chip"
                :class="{
                  'status-green': prod.stock > 10,
                  'status-amber': prod.stock > 0 && prod.stock <= 10,
                  'status-red': prod.stock <= 0
                }"
              >
                <span class="chip-dot"></span>
                <span>{{ prod.stock > 10 ? 'In Stock' : prod.stock > 0 ? 'Low Stock' : 'Out of Stock' }}</span>
              </span>
            </td>
            <td class="text-right">
              <div class="table-row-actions">
                <button class="action-edit-btn" title="Edit Product" @click="openEditModal(prod)">
                  ✏️ Edit
                </button>
                <button class="action-del-btn" title="Delete Product" @click="handleDelete(prod)">
                  🗑️
                </button>
              </div>
            </td>
          </tr>

          <tr v-if="filteredProducts.length === 0">
            <td colspan="7" class="empty-table-cell">
              <div class="empty-inventory-message">
                <span class="empty-ico">📦</span>
                <p>No products matching your search criteria.</p>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Add/Edit Product Modal Dialog -->
    <div v-if="isModalOpen" class="modal-overlay" @click.self="closeModal">
      <div class="product-modal-dialog">
        <div class="modal-dialog-header">
          <h3>{{ isEditing ? 'Edit Product Details' : 'Add New Product to Catalog' }}</h3>
          <button class="btn-close-modal" @click="closeModal">✕</button>
        </div>

        <div class="modal-dialog-body">
          <!-- Icon Picker -->
          <div class="form-field-group">
            <label class="field-label">Choose Emoji Icon</label>
            <div class="emoji-picker-grid">
              <button
                v-for="emoji in commonIcons"
                :key="emoji"
                type="button"
                class="emoji-pick-btn"
                :class="{ selected: formIcon === emoji }"
                @click="formIcon = emoji"
              >
                {{ emoji }}
              </button>
            </div>
          </div>

          <!-- Product Name -->
          <div class="form-field-group">
            <label class="field-label">Product Name *</label>
            <input
              v-model="formName"
              type="text"
              placeholder="e.g. Vanilla Iced Latte"
              class="form-text-input"
              required
            />
          </div>

          <div class="form-two-cols">
            <div class="form-field-group">
              <label class="field-label">SKU / Barcode Code</label>
              <input
                v-model="formSku"
                type="text"
                placeholder="e.g. BV-005"
                class="form-text-input font-mono"
              />
            </div>
            <div class="form-field-group">
              <label class="field-label">Category</label>
              <input
                v-model="formCategory"
                list="category-presets"
                placeholder="Category"
                class="form-text-input"
              />
              <datalist id="category-presets">
                <option value="Beverages" />
                <option value="Food" />
                <option value="Snacks" />
                <option value="Desserts" />
              </datalist>
            </div>
          </div>

          <div class="form-two-cols">
            <div class="form-field-group">
              <label class="field-label">Price (USD) *</label>
              <input
                v-model.number="formPrice"
                type="number"
                step="0.25"
                min="0"
                class="form-text-input"
                required
              />
            </div>
            <div class="form-field-group">
              <label class="field-label">Initial Stock (Units) *</label>
              <input
                v-model.number="formStock"
                type="number"
                min="0"
                class="form-text-input"
                required
              />
            </div>
          </div>
        </div>

        <div class="modal-dialog-footer">
          <button class="btn-dialog-cancel" @click="closeModal">Cancel</button>
          <button class="btn-dialog-save" @click="handleSave">
            {{ isEditing ? 'Save Changes' : 'Create Product' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.inventory-view {
  padding: 1.5rem;
  max-width: 1280px;
  margin: 0 auto;
}

/* KPI Banner */
.kpi-banner {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.kpi-box {
  background: #ffffff;
  border-radius: var(--radius-lg);
  padding: 1.15rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow-sm);
  transition: all 0.2s;
}

.kpi-box:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.kpi-icon-wrap {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
}

.kpi-icon-wrap.indigo { background: var(--primary-50); }
.kpi-icon-wrap.emerald { background: var(--success-50); }
.kpi-icon-wrap.amber { background: var(--warning-50); }
.kpi-icon-wrap.rose { background: var(--danger-50); }

.kpi-content {
  display: flex;
  flex-direction: column;
}

.kpi-title {
  font-size: 0.8rem;
  color: var(--text-secondary);
  font-weight: 600;
}

.kpi-metric {
  font-size: 1.55rem;
  font-weight: 800;
  color: var(--text-primary);
  font-family: var(--font-mono);
  line-height: 1.2;
}

.text-amber { color: var(--warning-600); }
.text-rose { color: var(--danger-600); }

/* Toolbar */
.inventory-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.15rem;
  flex-wrap: wrap;
}

.toolbar-search-filter {
  display: flex;
  gap: 0.75rem;
  flex: 1;
}

.search-box-input {
  display: flex;
  align-items: center;
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  padding: 0.55rem 0.85rem;
  flex: 1;
  max-width: 400px;
  box-shadow: var(--shadow-sm);
}

.search-box-input:focus-within {
  border-color: var(--primary-500);
}

.search-ico {
  margin-right: 0.5rem;
  opacity: 0.6;
}

.input-clean {
  border: none;
  background: transparent;
  width: 100%;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  outline: none;
}

.clear-btn {
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
}

.category-dropdown {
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

.btn-create-product {
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: #ffffff;
  border: none;
  padding: 0.65rem 1.25rem;
  border-radius: var(--radius-md);
  font-weight: 700;
  font-size: 0.875rem;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);
  transition: all 0.2s;
}

.btn-create-product:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(79, 70, 229, 0.4);
}

.plus-icon {
  font-size: 1.1rem;
  line-height: 1;
}

/* Table Card */
.table-card {
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.inventory-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.875rem;
}

.inventory-table th {
  background: var(--bg-subtle);
  padding: 0.95rem 1.15rem;
  font-weight: 700;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-light);
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.inventory-table td {
  padding: 0.95rem 1.15rem;
  border-bottom: 1px solid var(--border-light);
  vertical-align: middle;
}

.cell-product-name {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.table-emoji-box {
  width: 42px;
  height: 42px;
  background: var(--bg-subtle);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
}

.product-name-column {
  display: flex;
  flex-direction: column;
}

.p-title {
  color: var(--text-primary);
  font-weight: 700;
}

.p-category-sub {
  font-size: 0.725rem;
  color: var(--text-muted);
}

.sku-badge {
  font-family: var(--font-mono);
  background: var(--bg-subtle);
  padding: 0.2rem 0.5rem;
  border-radius: 6px;
  font-size: 0.775rem;
  color: var(--text-secondary);
  border: 1px solid var(--border-light);
}

.cat-pill-tag {
  background: var(--primary-50);
  color: var(--primary-600);
  padding: 0.2rem 0.55rem;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 600;
}

.price-cell-stack {
  display: flex;
  flex-direction: column;
}

.p-usd {
  font-weight: 800;
  color: var(--primary-600);
  font-family: var(--font-mono);
}

.p-khr {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.stock-stepper-control {
  display: inline-flex;
  align-items: center;
  background: var(--bg-subtle);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-sm);
  padding: 0.15rem;
  gap: 0.15rem;
}

.stock-stepper-control .step-btn {
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: 4px;
  padding: 0.15rem 0.4rem;
  font-size: 0.725rem;
  font-weight: 700;
  cursor: pointer;
  color: var(--text-secondary);
}

.stock-stepper-control .step-btn:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.stock-value-display {
  font-family: var(--font-mono);
  font-weight: 800;
  min-width: 32px;
  text-align: center;
  font-size: 0.85rem;
}

.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
}

.status-green { background: var(--success-50); color: var(--success-600); }
.status-amber { background: var(--warning-50); color: var(--warning-600); }
.status-red { background: var(--danger-50); color: var(--danger-600); }

.chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.text-right {
  text-align: right;
}

.table-row-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.action-edit-btn {
  background: #ffffff;
  border: 1px solid var(--border-light);
  padding: 0.35rem 0.75rem;
  border-radius: var(--radius-sm);
  font-weight: 600;
  font-size: 0.8rem;
  cursor: pointer;
  color: var(--text-secondary);
  transition: all 0.2s;
}

.action-edit-btn:hover {
  background: var(--primary-50);
  border-color: var(--primary-500);
  color: var(--primary-600);
}

.action-del-btn {
  background: #ffffff;
  border: 1px solid var(--border-light);
  padding: 0.35rem 0.55rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.2s;
}

.action-del-btn:hover {
  background: var(--danger-50);
  border-color: var(--danger-500);
}

.empty-table-cell {
  text-align: center;
  padding: 3rem;
  color: var(--text-muted);
}

.empty-inventory-message .empty-ico {
  font-size: 2.5rem;
  display: block;
  margin-bottom: 0.5rem;
  opacity: 0.4;
}

/* Modal Dialog */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 1rem;
  animation: fadeIn 0.2s;
}

.product-modal-dialog {
  background: #ffffff;
  border-radius: var(--radius-xl);
  width: 100%;
  max-width: 500px;
  box-shadow: var(--shadow-xl);
  overflow: hidden;
  animation: slideInUp 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.modal-dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem 1.5rem;
  background: #0f172a;
  color: #ffffff;
}

.modal-dialog-header h3 {
  font-size: 1.1rem;
  font-weight: 700;
}

.btn-close-modal {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: #fff;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  cursor: pointer;
}

.modal-dialog-body {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.form-field-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  flex: 1;
}

.field-label {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-secondary);
}

.form-text-input {
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  font-family: var(--font-sans);
  font-size: 0.9rem;
  outline: none;
  transition: all 0.2s;
}

.form-text-input:focus {
  border-color: var(--primary-500);
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
}

.font-mono {
  font-family: var(--font-mono);
}

.form-two-cols {
  display: flex;
  gap: 1rem;
}

.emoji-picker-grid {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
  background: var(--bg-subtle);
  padding: 0.65rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-light);
}

.emoji-pick-btn {
  background: transparent;
  border: 1px solid transparent;
  font-size: 1.35rem;
  padding: 0.25rem 0.45rem;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
}

.emoji-pick-btn:hover {
  transform: scale(1.2);
}

.emoji-pick-btn.selected {
  background: #ffffff;
  border-color: var(--primary-500);
  box-shadow: var(--shadow-sm);
  transform: scale(1.15);
}

.modal-dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  background: var(--bg-subtle);
  border-top: 1px solid var(--border-light);
}

.btn-dialog-cancel {
  padding: 0.65rem 1.15rem;
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  font-weight: 600;
  cursor: pointer;
}

.btn-dialog-save {
  padding: 0.65rem 1.5rem;
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: #ffffff;
  border: none;
  border-radius: var(--radius-md);
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);
}
</style>
