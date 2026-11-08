<script setup lang="ts">
import { ref, computed } from 'vue'
import { usePos } from '../composables/usePos'
import type { StaffMember, StoreSettings } from '../types/pos'

const {
  orders,
  products,
  storeSettings,
  staffList,
  currentCashier,
  showDualCurrency,
  formatUSD,
  formatKHR,
  showToast,
  addStaff,
  updateStaff,
  deleteStaff,
  switchCashier,
  exportDatabaseJSON,
  importDatabaseJSON,
  resetDemoData
} = usePos()

const adminSubTab = ref<'analytics' | 'settings' | 'staff' | 'backup'>('analytics')

// Analytics Computations
const totalRevenue = computed(() => orders.value.reduce((sum, o) => sum + o.total, 0))
const totalOrders = computed(() => orders.value.length)
const avgTicket = computed(() => (totalOrders.value > 0 ? totalRevenue.value / totalOrders.value : 0))

// Breakdown by Order Type
const orderTypeStats = computed(() => {
  const counts = { dine_in: 0, takeaway: 0, delivery: 0 }
  orders.value.forEach((o) => {
    if (counts[o.orderType] !== undefined) {
      counts[o.orderType] += 1
    }
  })
  const total = totalOrders.value || 1
  return {
    dineIn: { count: counts.dine_in, pct: Math.round((counts.dine_in / total) * 100) },
    takeaway: { count: counts.takeaway, pct: Math.round((counts.takeaway / total) * 100) },
    delivery: { count: counts.delivery, pct: Math.round((counts.delivery / total) * 100) }
  }
})

// Breakdown by Payment Method
const paymentStats = computed(() => {
  const counts = { cash: 0, card: 0, qr: 0 }
  const rev = { cash: 0, card: 0, qr: 0 }
  orders.value.forEach((o) => {
    counts[o.paymentMethod] += 1
    rev[o.paymentMethod] += o.total
  })
  const total = totalOrders.value || 1
  return {
    cash: { count: counts.cash, rev: rev.cash, pct: Math.round((counts.cash / total) * 100) },
    card: { count: counts.card, rev: rev.card, pct: Math.round((counts.card / total) * 100) },
    qr: { count: counts.qr, rev: rev.qr, pct: Math.round((counts.qr / total) * 100) }
  }
})

// Top 5 Best Selling Products
const topSellingProducts = computed(() => {
  const map = new Map<string, { name: string; icon: string; quantity: number; revenue: number }>()

  orders.value.forEach((ord) => {
    ord.items.forEach((item) => {
      const prod = products.value.find((p) => p.id === item.productId)
      const existing = map.get(item.productId) || {
        name: item.name,
        icon: prod?.icon || '📦',
        quantity: 0,
        revenue: 0
      }
      existing.quantity += item.quantity
      existing.revenue += item.total
      map.set(item.productId, existing)
    })
  })

  return Array.from(map.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5)
})

// Store Settings Form
const formStoreName = ref(storeSettings.value.storeName)
const formAddress = ref(storeSettings.value.address)
const formPhone = ref(storeSettings.value.phone)
const formTaxRate = ref(storeSettings.value.taxRate * 100)
const formExchangeRate = ref(storeSettings.value.exchangeRate)
const formReceiptMessage = ref(storeSettings.value.receiptMessage)

function saveStoreSettings() {
  storeSettings.value = {
    storeName: formStoreName.value.trim() || 'QuickPOS Store',
    address: formAddress.value.trim(),
    phone: formPhone.value.trim(),
    taxRate: Math.max(0, formTaxRate.value / 100),
    exchangeRate: Math.max(100, formExchangeRate.value),
    receiptMessage: formReceiptMessage.value.trim()
  }
  showToast('Settings Saved', 'Store and tax configurations have been updated.', 'success')
}

// Staff Modal
const showStaffModal = ref(false)
const staffEditing = ref(false)
const staffFormId = ref('')
const staffFormName = ref('')
const staffFormRole = ref<'Admin' | 'Manager' | 'Cashier'>('Cashier')
const staffFormPin = ref('1234')
const staffFormStatus = ref<'active' | 'offline'>('active')

function openAddStaff() {
  staffEditing.value = false
  staffFormId.value = ''
  staffFormName.value = ''
  staffFormRole.value = 'Cashier'
  staffFormPin.value = '1234'
  staffFormStatus.value = 'active'
  showStaffModal.value = true
}

function openEditStaff(s: StaffMember) {
  staffEditing.value = true
  staffFormId.value = s.id
  staffFormName.value = s.name
  staffFormRole.value = s.role
  staffFormPin.value = s.pin
  staffFormStatus.value = s.status
  showStaffModal.value = true
}

function saveStaff() {
  if (!staffFormName.value.trim()) {
    showToast('Name Required', 'Please enter a staff name', 'warning')
    return
  }

  if (staffEditing.value) {
    updateStaff({
      id: staffFormId.value,
      name: staffFormName.value.trim(),
      role: staffFormRole.value,
      pin: staffFormPin.value || '1234',
      status: staffFormStatus.value
    })
  } else {
    addStaff({
      name: staffFormName.value.trim(),
      role: staffFormRole.value,
      pin: staffFormPin.value || '1234',
      status: staffFormStatus.value
    })
  }
  showStaffModal.value = false
}

// Backup & Restore
const importJsonText = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

function onFileSelected(event: Event) {
  const target = event.target as HTMLInputElement
  if (!target.files || target.files.length === 0) return
  const file = target.files[0]
  if (file) {
    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      if (content) {
        importDatabaseJSON(content)
      }
    }
    reader.readAsText(file)
  }
}
</script>

<template>
  <div class="admin-dashboard-container">
    <!-- Admin Top Banner -->
    <div class="admin-hero-banner">
      <div class="admin-hero-title">
        <div class="admin-badge-icon">⚙️</div>
        <div>
          <h2>Admin Control Center</h2>
          <p class="admin-sub">Manage store profiles, view performance metrics, staff permissions & DevOps backups</p>
        </div>
      </div>

      <!-- Sub Navigation Pills -->
      <div class="admin-nav-tabs">
        <button
          class="subtab-btn"
          :class="{ active: adminSubTab === 'analytics' }"
          @click="adminSubTab = 'analytics'"
        >
          <span>📊 Overview & Insights</span>
        </button>

        <button
          class="subtab-btn"
          :class="{ active: adminSubTab === 'settings' }"
          @click="adminSubTab = 'settings'"
        >
          <span>🏪 Store Configurations</span>
        </button>

        <button
          class="subtab-btn"
          :class="{ active: adminSubTab === 'staff' }"
          @click="adminSubTab = 'staff'"
        >
          <span>👥 Cashiers & Staff</span>
        </button>

        <button
          class="subtab-btn"
          :class="{ active: adminSubTab === 'backup' }"
          @click="adminSubTab = 'backup'"
        >
          <span>💾 Backup & DevOps Info</span>
        </button>
      </div>
    </div>

    <!-- SUB-TAB 1: ANALYTICS & INSIGHTS -->
    <section v-if="adminSubTab === 'analytics'" class="admin-tab-content">
      <!-- 4 Quick Stats -->
      <div class="stats-overview-grid">
        <div class="stat-card">
          <div class="stat-icon-wrap emerald">💵</div>
          <div class="stat-detail">
            <span class="stat-title">Total Gross Sales</span>
            <span class="stat-amount text-emerald">{{ formatUSD(totalRevenue) }}</span>
            <span v-if="showDualCurrency" class="stat-aux">{{ formatKHR(totalRevenue) }}</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon-wrap indigo">🧾</div>
          <div class="stat-detail">
            <span class="stat-title">Completed Orders</span>
            <span class="stat-amount">{{ totalOrders }}</span>
            <span class="stat-aux">Sales recorded</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon-wrap purple">🛒</div>
          <div class="stat-detail">
            <span class="stat-title">Average Ticket Size</span>
            <span class="stat-amount">{{ formatUSD(avgTicket) }}</span>
            <span class="stat-aux">Per transaction</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon-wrap amber">📦</div>
          <div class="stat-detail">
            <span class="stat-title">Active Products</span>
            <span class="stat-amount">{{ products.length }}</span>
            <span class="stat-aux">Catalog SKUs</span>
          </div>
        </div>
      </div>

      <!-- Charts & Distributions Grid -->
      <div class="distributions-grid">
        <!-- Order Type Distribution -->
        <div class="insight-box">
          <h3 class="box-heading">🍽️ Sales by Fulfillment Type</h3>
          <p class="box-desc">Distribution of how customers received their orders</p>

          <div class="distribution-bars">
            <div class="dist-row">
              <div class="dist-labels">
                <span>Dine-In</span>
                <strong>{{ orderTypeStats.dineIn.count }} ({{ orderTypeStats.dineIn.pct }}%)</strong>
              </div>
              <div class="progress-track">
                <div class="progress-bar indigo-bar" :style="{ width: orderTypeStats.dineIn.pct + '%' }"></div>
              </div>
            </div>

            <div class="dist-row">
              <div class="dist-labels">
                <span>Takeout</span>
                <strong>{{ orderTypeStats.takeaway.count }} ({{ orderTypeStats.takeaway.pct }}%)</strong>
              </div>
              <div class="progress-track">
                <div class="progress-bar emerald-bar" :style="{ width: orderTypeStats.takeaway.pct + '%' }"></div>
              </div>
            </div>

            <div class="dist-row">
              <div class="dist-labels">
                <span>Delivery</span>
                <strong>{{ orderTypeStats.delivery.count }} ({{ orderTypeStats.delivery.pct }}%)</strong>
              </div>
              <div class="progress-track">
                <div class="progress-bar amber-bar" :style="{ width: orderTypeStats.delivery.pct + '%' }"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Payment Method Breakdown -->
        <div class="insight-box">
          <h3 class="box-heading">💳 Payment Method Shares</h3>
          <p class="box-desc">Volume and revenue by tender method</p>

          <div class="distribution-bars">
            <div class="dist-row">
              <div class="dist-labels">
                <span>💵 Cash</span>
                <strong>{{ formatUSD(paymentStats.cash.rev) }} • {{ paymentStats.cash.pct }}%</strong>
              </div>
              <div class="progress-track">
                <div class="progress-bar emerald-bar" :style="{ width: paymentStats.cash.pct + '%' }"></div>
              </div>
            </div>

            <div class="dist-row">
              <div class="dist-labels">
                <span>💳 Card</span>
                <strong>{{ formatUSD(paymentStats.card.rev) }} • {{ paymentStats.card.pct }}%</strong>
              </div>
              <div class="progress-track">
                <div class="progress-bar indigo-bar" :style="{ width: paymentStats.card.pct + '%' }"></div>
              </div>
            </div>

            <div class="dist-row">
              <div class="dist-labels">
                <span>📱 KHQR / Mobile</span>
                <strong>{{ formatUSD(paymentStats.qr.rev) }} • {{ paymentStats.qr.pct }}%</strong>
              </div>
              <div class="progress-track">
                <div class="progress-bar purple-bar" :style="{ width: paymentStats.qr.pct + '%' }"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Top Selling Products Leaderboard -->
      <div class="insight-box mt-4">
        <h3 class="box-heading">🏆 Top 5 Best-Selling Products</h3>
        <p class="box-desc">Highest volume items based on customer orders</p>

        <div v-if="topSellingProducts.length > 0" class="top-products-table-wrap">
          <table class="top-products-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Item</th>
                <th>Units Dispensed</th>
                <th class="text-right">Total Revenue</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(tp, idx) in topSellingProducts" :key="tp.name">
                <td class="rank-cell">
                  <span class="rank-badge" :class="'rank-' + (idx + 1)">#{{ idx + 1 }}</span>
                </td>
                <td class="item-name-cell">
                  <span class="tp-icon">{{ tp.icon }}</span>
                  <strong>{{ tp.name }}</strong>
                </td>
                <td>
                  <span class="units-pill">{{ tp.quantity }} sold</span>
                </td>
                <td class="text-right">
                  <strong class="tp-rev text-emerald">{{ formatUSD(tp.revenue) }}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="empty-top-state">
          <span>📊</span>
          <p>No sales recorded yet to calculate best sellers.</p>
        </div>
      </div>
    </section>

    <!-- SUB-TAB 2: STORE SETTINGS -->
    <section v-else-if="adminSubTab === 'settings'" class="admin-tab-content">
      <div class="settings-card-wrapper">
        <div class="settings-header">
          <h3>Store & Branch Configuration</h3>
          <p>These details are automatically printed on customer receipts and used for tax calculations.</p>
        </div>

        <div class="settings-form">
          <div class="form-row">
            <div class="form-group flex-1">
              <label>Store / Business Name *</label>
              <input v-model="formStoreName" type="text" class="admin-input" placeholder="e.g. QuickPOS Pro" />
            </div>

            <div class="form-group flex-1">
              <label>Contact Phone Number</label>
              <input v-model="formPhone" type="text" class="admin-input" placeholder="e.g. +855 (0) 53 952 900" />
            </div>
          </div>

          <div class="form-group">
            <label>Store Physical Address</label>
            <input v-model="formAddress" type="text" class="admin-input" placeholder="e.g. National Highway 5, Battambang, Cambodia" />
          </div>

          <div class="form-row">
            <div class="form-group flex-1">
              <label>Sales Tax / VAT Rate (%)</label>
              <div class="input-with-affix">
                <input v-model.number="formTaxRate" type="number" step="1" min="0" max="100" class="admin-input" />
                <span class="affix">%</span>
              </div>
              <small class="field-hint">Default VAT applied to all customer orders</small>
            </div>

            <div class="form-group flex-1">
              <label>Exchange Rate ($1 USD in KHR ៛)</label>
              <div class="input-with-affix">
                <input v-model.number="formExchangeRate" type="number" step="50" min="100" class="admin-input" />
                <span class="affix">៛</span>
              </div>
              <small class="field-hint">Used for live dual currency ($/៛) calculation</small>
            </div>
          </div>

          <div class="form-group">
            <label>Custom Receipt Footer Note</label>
            <textarea v-model="formReceiptMessage" rows="2" class="admin-textarea" placeholder="Thank you message printed at the bottom of the receipt..."></textarea>
          </div>

          <div class="form-actions-row">
            <button class="btn-save-settings" @click="saveStoreSettings">
              💾 Save Store Configuration
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- SUB-TAB 3: STAFF & CASHIERS -->
    <section v-else-if="adminSubTab === 'staff'" class="admin-tab-content">
      <div class="staff-mgmt-card">
        <div class="staff-header-row">
          <div>
            <h3>Cashiers & Staff Management</h3>
            <p>Assign roles and switch who is currently logged into Station 01.</p>
          </div>
          <button class="btn-add-staff" @click="openAddStaff">
            <span>+ Add Staff Member</span>
          </button>
        </div>

        <!-- Current Operating Cashier Box -->
        <div class="active-cashier-alert">
          <div class="active-badge">CURRENTLY OPERATING STATION</div>
          <div class="active-cashier-info">
            <span class="ac-avatar">👤</span>
            <div>
              <strong>{{ currentCashier.name }}</strong>
              <span class="ac-role-chip">{{ currentCashier.role }}</span>
            </div>
          </div>
        </div>

        <!-- Staff List Table -->
        <div class="staff-table-wrap">
          <table class="staff-table">
            <thead>
              <tr>
                <th>Staff Name</th>
                <th>Role</th>
                <th>Security PIN</th>
                <th>Status</th>
                <th>Active Session</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="staff in staffList" :key="staff.id">
                <td>
                  <div class="staff-name-col">
                    <span class="staff-avatar-mini">👤</span>
                    <strong>{{ staff.name }}</strong>
                  </div>
                </td>
                <td>
                  <span class="role-badge" :class="staff.role.toLowerCase()">{{ staff.role }}</span>
                </td>
                <td>
                  <code class="pin-code">•••• ({{ staff.pin }})</code>
                </td>
                <td>
                  <span class="status-indicator-tag" :class="staff.status">
                    {{ staff.status === 'active' ? '🟢 Online' : '⚪ Offline' }}
                  </span>
                </td>
                <td>
                  <button
                    v-if="currentCashier.id !== staff.id"
                    class="btn-switch-cashier"
                    @click="switchCashier(staff)"
                  >
                    Switch to this Cashier
                  </button>
                  <span v-else class="current-session-tag">Active User ✓</span>
                </td>
                <td class="text-right">
                  <div class="staff-actions-cell">
                    <button class="btn-edit-staff" title="Edit Staff" @click="openEditStaff(staff)">✏️ Edit</button>
                    <button class="btn-del-staff" title="Delete Staff" @click="deleteStaff(staff.id)">🗑️</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Add/Edit Staff Modal -->
      <div v-if="showStaffModal" class="modal-backdrop" @click.self="showStaffModal = false">
        <div class="staff-dialog">
          <div class="staff-dialog-header">
            <h3>{{ staffEditing ? 'Edit Staff Details' : 'Add New Staff Member' }}</h3>
            <button class="btn-close-dialog" @click="showStaffModal = false">✕</button>
          </div>
          <div class="staff-dialog-body">
            <div class="form-group">
              <label>Full Name *</label>
              <input v-model="staffFormName" type="text" class="admin-input" placeholder="e.g. Sophea Chan" required />
            </div>

            <div class="form-row">
              <div class="form-group flex-1">
                <label>System Role</label>
                <select v-model="staffFormRole" class="admin-input">
                  <option value="Cashier">Cashier</option>
                  <option value="Manager">Manager</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>

              <div class="form-group flex-1">
                <label>Access PIN (4 digits)</label>
                <input v-model="staffFormPin" type="password" maxlength="6" class="admin-input font-mono" placeholder="1234" />
              </div>
            </div>

            <div class="form-group">
              <label>Status</label>
              <select v-model="staffFormStatus" class="admin-input">
                <option value="active">Active (On Duty)</option>
                <option value="offline">Offline (Off Duty)</option>
              </select>
            </div>
          </div>
          <div class="staff-dialog-footer">
            <button class="btn-cancel" @click="showStaffModal = false">Cancel</button>
            <button class="btn-save" @click="saveStaff">{{ staffEditing ? 'Save Staff' : 'Add Staff' }}</button>
          </div>
        </div>
      </div>
    </section>

    <!-- SUB-TAB 4: BACKUP & DEVOPS INFO -->
    <section v-else-if="adminSubTab === 'backup'" class="admin-tab-content">
      <div class="backup-grid">
        <!-- Database Backup / Restore -->
        <div class="backup-card">
          <div class="backup-icon">💾</div>
          <h3>Full System Data Backup & Restore</h3>
          <p>Download your products, staff settings, and sales transactions as a portable JSON snapshot.</p>

          <div class="backup-action-btns">
            <button class="btn-export-json" @click="exportDatabaseJSON">
              <span>📥 Download Backup (JSON)</span>
            </button>

            <label class="btn-import-json">
              <span>📤 Upload & Restore File</span>
              <input
                ref="fileInput"
                type="file"
                accept=".json"
                class="hidden-file-input"
                @change="onFileSelected"
              />
            </label>
          </div>
        </div>

        <!-- DevOps & Container Info -->
        <div class="devops-info-card">
          <div class="devops-badge-title">
            <span class="docker-icon">🐳</span>
            <h3>DevOps & Container Architecture</h3>
          </div>
          <p class="devops-desc">Runtime and container deployment specification for this project:</p>

          <div class="devops-spec-list">
            <div class="spec-item">
              <span class="spec-label">Multi-Stage Build:</span>
              <code class="spec-val">node:22-alpine ➔ nginx:alpine</code>
            </div>
            <div class="spec-item">
              <span class="spec-label">Container Web Server:</span>
              <code class="spec-val">Nginx 1.25+ (Alpine Linux)</code>
            </div>
            <div class="spec-item">
              <span class="spec-label">Exposed Container Port:</span>
              <code class="spec-val">80 (Host Port: 8080)</code>
            </div>
            <div class="spec-item">
              <span class="spec-label">Client SPA Routing:</span>
              <code class="spec-val">try_files $uri $uri/ /index.html</code>
            </div>
            <div class="spec-item">
              <span class="spec-label">State Persistence:</span>
              <code class="spec-val">Client LocalStorage (pos_v2 keys)</code>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.admin-dashboard-container {
  padding: 1.5rem;
  max-width: 1280px;
  margin: 0 auto;
}

/* Hero Banner */
.admin-hero-banner {
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-xl);
  padding: 1.5rem;
  box-shadow: var(--shadow-sm);
  margin-bottom: 1.5rem;
}

.admin-hero-title {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.25rem;
}

.admin-badge-icon {
  width: 52px;
  height: 52px;
  background: var(--primary-50);
  border: 1px solid var(--primary-100);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
}

.admin-hero-title h2 {
  font-size: 1.35rem;
  font-weight: 800;
  color: var(--text-primary);
}

.admin-sub {
  font-size: 0.85rem;
  color: var(--text-muted);
  margin-top: 2px;
}

.admin-nav-tabs {
  display: flex;
  gap: 0.5rem;
  background: var(--bg-subtle);
  padding: 4px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-light);
  overflow-x: auto;
}

.subtab-btn {
  padding: 0.6rem 1.15rem;
  border-radius: var(--radius-sm);
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.subtab-btn:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.6);
}

.subtab-btn.active {
  background: #ffffff;
  color: var(--primary-600);
  box-shadow: var(--shadow-sm);
}

/* Content Area */
.admin-tab-content {
  animation: fadeIn 0.2s;
}

/* Stats Overview */
.stats-overview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 1.15rem;
  margin-bottom: 1.5rem;
}

.stat-card {
  background: #ffffff;
  border-radius: var(--radius-lg);
  padding: 1.25rem;
  display: flex;
  align-items: center;
  gap: 1.15rem;
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow-sm);
}

.stat-icon-wrap {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
}

.stat-icon-wrap.emerald { background: var(--success-50); }
.stat-icon-wrap.indigo { background: var(--primary-50); }
.stat-icon-wrap.purple { background: #faf5ff; }
.stat-icon-wrap.amber { background: var(--warning-50); }

.stat-detail {
  display: flex;
  flex-direction: column;
}

.stat-title {
  font-size: 0.775rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.stat-amount {
  font-size: 1.5rem;
  font-weight: 800;
  font-family: var(--font-mono);
  color: var(--text-primary);
  line-height: 1.2;
}

.stat-aux {
  font-size: 0.725rem;
  color: var(--text-muted);
  font-weight: 600;
}

/* Distributions */
.distributions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 1.25rem;
}

.insight-box {
  background: #ffffff;
  border-radius: var(--radius-lg);
  padding: 1.35rem;
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow-sm);
}

.box-heading {
  font-size: 1.05rem;
  font-weight: 800;
  color: var(--text-primary);
}

.box-desc {
  font-size: 0.775rem;
  color: var(--text-muted);
  margin: 0.25rem 0 1rem 0;
}

.distribution-bars {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.dist-row {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.dist-labels {
  display: flex;
  justify-content: space-between;
  font-size: 0.825rem;
  color: var(--text-secondary);
}

.progress-track {
  height: 8px;
  background: var(--bg-subtle);
  border-radius: 9999px;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  border-radius: 9999px;
  transition: width 0.3s ease;
}

.indigo-bar { background: var(--primary-600); }
.emerald-bar { background: var(--success-500); }
.amber-bar { background: var(--warning-500); }
.purple-bar { background: #9333ea; }

.mt-4 { margin-top: 1.25rem; }

/* Top Products Table */
.top-products-table-wrap {
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.top-products-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.top-products-table th {
  background: var(--bg-subtle);
  padding: 0.75rem 1rem;
  text-align: left;
  font-size: 0.775rem;
  color: var(--text-secondary);
  font-weight: 700;
}

.top-products-table td {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--border-light);
  vertical-align: middle;
}

.rank-cell { width: 60px; }

.rank-badge {
  font-size: 0.75rem;
  font-weight: 800;
  padding: 0.15rem 0.5rem;
  border-radius: 6px;
}

.rank-1 { background: #fef3c7; color: #b45309; }
.rank-2 { background: #f1f5f9; color: #475569; }
.rank-3 { background: #ffedd5; color: #c2410c; }
.rank-4, .rank-5 { background: var(--bg-subtle); color: var(--text-muted); }

.item-name-cell {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.tp-icon { font-size: 1.3rem; }

.units-pill {
  background: var(--bg-subtle);
  padding: 0.2rem 0.55rem;
  border-radius: 6px;
  font-size: 0.775rem;
  font-weight: 600;
}

.tp-rev { font-family: var(--font-mono); }

.empty-top-state {
  text-align: center;
  padding: 2.5rem;
  color: var(--text-muted);
}

/* Store Settings Card */
.settings-card-wrapper {
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-xl);
  padding: 1.75rem;
  box-shadow: var(--shadow-sm);
  max-width: 800px;
}

.settings-header {
  margin-bottom: 1.5rem;
  border-bottom: 1px solid var(--border-light);
  padding-bottom: 1rem;
}

.settings-header h3 {
  font-size: 1.2rem;
  font-weight: 800;
}

.settings-header p {
  font-size: 0.825rem;
  color: var(--text-muted);
  margin-top: 0.25rem;
}

.settings-form {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.form-row {
  display: flex;
  gap: 1.25rem;
}

.flex-1 { flex: 1; }

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.form-group label {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-secondary);
}

.admin-input, .admin-textarea {
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  font-family: var(--font-sans);
  font-size: 0.9rem;
  outline: none;
  transition: all 0.2s;
}

.admin-input:focus, .admin-textarea:focus {
  border-color: var(--primary-500);
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
}

.input-with-affix {
  display: flex;
  align-items: center;
  position: relative;
}

.input-with-affix input {
  padding-right: 2.2rem;
  width: 100%;
}

.affix {
  position: absolute;
  right: 0.85rem;
  font-weight: 700;
  color: var(--text-muted);
}

.field-hint {
  font-size: 0.725rem;
  color: var(--text-muted);
}

.btn-save-settings {
  padding: 0.8rem 1.6rem;
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: #ffffff;
  border: none;
  border-radius: var(--radius-md);
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);
  transition: all 0.2s;
}

.btn-save-settings:hover {
  transform: translateY(-1px);
}

/* Staff Management */
.staff-mgmt-card {
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-xl);
  padding: 1.5rem;
  box-shadow: var(--shadow-sm);
}

.staff-header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
}

.staff-header-row h3 {
  font-size: 1.15rem;
  font-weight: 800;
}

.staff-header-row p {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.btn-add-staff {
  background: var(--primary-50);
  border: 1px solid var(--primary-100);
  color: var(--primary-600);
  padding: 0.55rem 1rem;
  border-radius: var(--radius-md);
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
}

.btn-add-staff:hover {
  background: var(--primary-600);
  color: #ffffff;
}

.active-cashier-alert {
  background: var(--bg-subtle);
  border: 1px dashed var(--border-light);
  border-radius: var(--radius-md);
  padding: 0.85rem 1.15rem;
  margin-bottom: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.active-badge {
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--text-muted);
  letter-spacing: 0.05em;
}

.active-cashier-info {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.ac-avatar { font-size: 1.4rem; }

.ac-role-chip {
  background: var(--primary-50);
  color: var(--primary-600);
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
  margin-left: 0.4rem;
}

.staff-table-wrap {
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.staff-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.staff-table th {
  background: var(--bg-subtle);
  padding: 0.85rem 1rem;
  text-align: left;
  font-size: 0.775rem;
  color: var(--text-secondary);
  font-weight: 700;
}

.staff-table td {
  padding: 0.85rem 1rem;
  border-bottom: 1px solid var(--border-light);
  vertical-align: middle;
}

.staff-name-col {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.staff-avatar-mini {
  width: 28px;
  height: 28px;
  background: var(--bg-subtle);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
}

.role-badge {
  padding: 0.15rem 0.5rem;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 700;
}

.role-badge.admin { background: #fef2f2; color: #dc2626; }
.role-badge.manager { background: #eff6ff; color: #2563eb; }
.role-badge.cashier { background: #f0fdf4; color: #16a34a; }

.pin-code {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--text-muted);
}

.status-indicator-tag {
  font-size: 0.75rem;
  font-weight: 600;
}

.btn-switch-cashier {
  background: #ffffff;
  border: 1px solid var(--border-light);
  padding: 0.35rem 0.75rem;
  border-radius: var(--radius-sm);
  font-size: 0.775rem;
  font-weight: 700;
  color: var(--primary-600);
  cursor: pointer;
}

.btn-switch-cashier:hover {
  background: var(--primary-50);
}

.current-session-tag {
  font-size: 0.75rem;
  font-weight: 800;
  color: var(--success-600);
}

.staff-actions-cell {
  display: flex;
  justify-content: flex-end;
  gap: 0.4rem;
}

.btn-edit-staff, .btn-del-staff {
  background: #ffffff;
  border: 1px solid var(--border-light);
  padding: 0.3rem 0.55rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 0.775rem;
}

.btn-edit-staff:hover { background: var(--bg-subtle); }
.btn-del-staff:hover { background: #fee2e2; border-color: #fca5a5; }

/* Backup & DevOps Card */
.backup-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 1.5rem;
}

.backup-card, .devops-info-card {
  background: #ffffff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-xl);
  padding: 1.75rem;
  box-shadow: var(--shadow-sm);
}

.backup-icon {
  font-size: 2.5rem;
  margin-bottom: 0.5rem;
}

.backup-card h3 {
  font-size: 1.15rem;
  font-weight: 800;
}

.backup-card p {
  font-size: 0.85rem;
  color: var(--text-muted);
  margin: 0.35rem 0 1.25rem 0;
}

.backup-action-btns {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.btn-export-json {
  padding: 0.85rem 1.25rem;
  background: linear-gradient(135deg, #059669, #10b981);
  color: #ffffff;
  border: none;
  border-radius: var(--radius-md);
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}

.btn-import-json {
  padding: 0.85rem 1.25rem;
  background: var(--bg-subtle);
  border: 1px dashed var(--border-light);
  color: var(--text-primary);
  border-radius: var(--radius-md);
  font-weight: 700;
  font-size: 0.9rem;
  text-align: center;
  cursor: pointer;
  display: block;
}

.btn-import-json:hover {
  background: #ffffff;
  border-color: var(--primary-500);
}

.hidden-file-input {
  display: none;
}

.devops-badge-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.35rem;
}

.docker-icon { font-size: 1.8rem; }

.devops-badge-title h3 {
  font-size: 1.15rem;
  font-weight: 800;
}

.devops-desc {
  font-size: 0.825rem;
  color: var(--text-muted);
  margin-bottom: 1.15rem;
}

.devops-spec-list {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.spec-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.55rem 0.75rem;
  background: var(--bg-subtle);
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
}

.spec-label {
  color: var(--text-secondary);
  font-weight: 600;
}

.spec-val {
  font-family: var(--font-mono);
  color: var(--primary-700);
  font-weight: 700;
}

/* Dialogs */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.staff-dialog {
  background: #ffffff;
  border-radius: var(--radius-xl);
  width: 90%;
  max-width: 440px;
  overflow: hidden;
  box-shadow: var(--shadow-xl);
}

.staff-dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem;
  background: #0f172a;
  color: #fff;
}

.btn-close-dialog {
  background: transparent;
  border: none;
  color: #fff;
  font-size: 1rem;
  cursor: pointer;
}

.staff-dialog-body {
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.staff-dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.25rem;
  background: var(--bg-subtle);
  border-top: 1px solid var(--border-light);
}

.btn-cancel {
  padding: 0.6rem 1rem;
  background: #fff;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-sm);
  font-weight: 600;
  cursor: pointer;
}

.btn-save {
  padding: 0.6rem 1.25rem;
  background: var(--primary-600);
  color: #fff;
  border: none;
  border-radius: var(--radius-sm);
  font-weight: 700;
  cursor: pointer;
}
</style>

