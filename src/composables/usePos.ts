import { ref, computed, watch } from 'vue'
import type { Product, CartItem, Order, PaymentMethod, OrderType, OrderItem, ToastMessage, StoreSettings, StaffMember } from '../types/pos'
import { INITIAL_PRODUCTS } from '../data/initialData'

const STORAGE_KEY_PRODUCTS = 'pos_products_data_v2'
const STORAGE_KEY_ORDERS = 'pos_orders_data_v2'
const STORAGE_KEY_SETTINGS = 'pos_settings_data_v2'
const STORAGE_KEY_STAFF = 'pos_staff_data_v2'

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'QuickPOS Pro Store',
  address: 'National Highway 5, Battambang, Cambodia',
  phone: '+855 (0) 53 952 900',
  taxRate: 0.1,
  exchangeRate: 4100,
  receiptMessage: 'Thank you for choosing QuickPOS! Please retain receipt for returns.'
}

const DEFAULT_STAFF: StaffMember[] = [
  { id: 'stf-1', name: 'Alex Rivera', role: 'Admin', pin: '1234', status: 'active' },
  { id: 'stf-2', name: 'Sophea Vuth', role: 'Manager', pin: '2345', status: 'active' },
  { id: 'stf-3', name: 'Dara Chan', role: 'Cashier', pin: '3456', status: 'offline' }
]

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch (e) {
    console.error(`Failed to load ${key} from storage:`, e)
    return fallback
  }
}

// Global state across components
const products = ref<Product[]>(loadFromStorage(STORAGE_KEY_PRODUCTS, INITIAL_PRODUCTS))
const orders = ref<Order[]>(loadFromStorage(STORAGE_KEY_ORDERS, []))
const storeSettings = ref<StoreSettings>(loadFromStorage(STORAGE_KEY_SETTINGS, DEFAULT_SETTINGS))
const staffList = ref<StaffMember[]>(loadFromStorage(STORAGE_KEY_STAFF, DEFAULT_STAFF))
const currentCashier = ref<StaffMember>(staffList.value[0] || DEFAULT_STAFF[0]!)

const cart = ref<CartItem[]>([])
const activeTab = ref<'register' | 'products' | 'sales' | 'admin'>('register')
const selectedReceipt = ref<Order | null>(null)
const orderType = ref<OrderType>('dine_in')
const customerName = ref<string>('')

// Configurable rates & settings
const discountRate = ref<number>(0)
const taxRate = computed(() => storeSettings.value.taxRate)
const exchangeRate = computed(() => storeSettings.value.exchangeRate)
const showDualCurrency = ref<boolean>(true)

// Toast Notifications
const toasts = ref<ToastMessage[]>([])

function showToast(title: string, message: string, type: ToastMessage['type'] = 'info') {
  const id = 'toast-' + Math.random().toString(36).substring(2, 9)
  const newToast: ToastMessage = { id, title, message, type }
  toasts.value.push(newToast)
  setTimeout(() => {
    removeToast(id)
  }, 3200)
}

function removeToast(id: string) {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

// Subtle audio feedback using Web Audio API
function playBeep(freq = 600, duration = 0.08, type: OscillatorType = 'sine') {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioContextClass) return
    const ctx = new AudioContextClass()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.06, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + duration)
  } catch {
    // Ignore audio autoplay restrictions
  }
}

// Watchers for persistence
watch(
  products,
  (val) => {
    localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(val))
  },
  { deep: true }
)

watch(
  orders,
  (val) => {
    localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(val))
  },
  { deep: true }
)

watch(
  storeSettings,
  (val) => {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(val))
  },
  { deep: true }
)

watch(
  staffList,
  (val) => {
    localStorage.setItem(STORAGE_KEY_STAFF, JSON.stringify(val))
  },
  { deep: true }
)

export function usePos() {
  const categories = computed(() => {
    const set = new Set(products.value.map((p) => p.category))
    return ['All', ...Array.from(set)]
  })

  // Cart Computations
  const subtotal = computed(() => {
    return cart.value.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  })

  const discountAmount = computed(() => {
    return subtotal.value * discountRate.value
  })

  const taxableAmount = computed(() => {
    return Math.max(0, subtotal.value - discountAmount.value)
  })

  const taxAmount = computed(() => {
    return taxableAmount.value * taxRate.value
  })

  const total = computed(() => {
    return taxableAmount.value + taxAmount.value
  })

  const totalInKHR = computed(() => {
    return Math.round(total.value * exchangeRate.value)
  })

  const totalCartItems = computed(() => {
    return cart.value.reduce((sum, item) => sum + item.quantity, 0)
  })

  // Formatting helpers
  function formatUSD(val: number): string {
    return '$' + val.toFixed(2)
  }

  function formatKHR(val: number): string {
    return new Intl.NumberFormat('km-KH').format(Math.round(val * exchangeRate.value)) + ' ៛'
  }

  function formatDual(val: number): string {
    if (!showDualCurrency.value) return formatUSD(val)
    return `${formatUSD(val)} (${formatKHR(val)})`
  }

  // Cart operations
  function addToCart(product: Product) {
    if (product.stock <= 0) {
      showToast('Out of Stock', `${product.name} is currently out of stock.`, 'warning')
      return
    }

    const existing = cart.value.find((item) => item.product.id === product.id)
    if (existing) {
      if (existing.quantity < product.stock) {
        existing.quantity += 1
        playBeep(750, 0.06)
        showToast('Cart Updated', `Increased ${product.name} to ${existing.quantity}`, 'info')
      } else {
        showToast('Stock Limit', `Cannot add more. Only ${product.stock} available.`, 'warning')
      }
    } else {
      cart.value.push({
        product: { ...product },
        quantity: 1
      })
      playBeep(880, 0.08)
      showToast('Item Added', `${product.name} added to current order`, 'success')
    }
  }

  function updateQuantity(productId: string, quantity: number) {
    const item = cart.value.find((i) => i.product.id === productId)
    if (!item) return

    const product = products.value.find((p) => p.id === productId)
    const maxStock = product ? product.stock : item.product.stock

    if (quantity <= 0) {
      removeFromCart(productId)
    } else if (quantity <= maxStock) {
      item.quantity = quantity
      playBeep(650, 0.05)
    } else {
      item.quantity = maxStock
      showToast('Stock Limit', `Maximum available stock reached (${maxStock})`, 'warning')
    }
  }

  function removeFromCart(productId: string) {
    const index = cart.value.findIndex((i) => i.product.id === productId)
    if (index !== -1) {
      const removed = cart.value[index]
      cart.value.splice(index, 1)
      playBeep(440, 0.08)
      if (removed) {
        showToast('Item Removed', `Removed ${removed.product.name} from order`, 'info')
      }
    }
  }

  function clearCart() {
    if (cart.value.length === 0) return
    cart.value = []
    discountRate.value = 0
    customerName.value = ''
    playBeep(350, 0.1)
    showToast('Cart Cleared', 'Order cart has been emptied', 'info')
  }

  // Checkout
  function completeCheckout(
    paymentMethod: PaymentMethod,
    amountPaid: number
  ): { success: boolean; error?: string; order?: Order } {
    if (cart.value.length === 0) {
      return { success: false, error: 'Cannot checkout with an empty order' }
    }

    const orderTotal = total.value
    if (paymentMethod === 'cash' && amountPaid < orderTotal) {
      return { success: false, error: `Paid amount ($${amountPaid.toFixed(2)}) is less than total ($${orderTotal.toFixed(2)})` }
    }

    // Verify stock availability
    for (const item of cart.value) {
      const prod = products.value.find((p) => p.id === item.product.id)
      if (!prod || prod.stock < item.quantity) {
        return {
          success: false,
          error: `Insufficient stock for "${item.product.name}". Available: ${prod?.stock ?? 0}`
        }
      }
    }

    // Deduct stock
    for (const item of cart.value) {
      const prod = products.value.find((p) => p.id === item.product.id)
      if (prod) {
        prod.stock -= item.quantity
      }
    }

    // Create order record
    const now = new Date()
    const orderItems: OrderItem[] = cart.value.map((item) => ({
      productId: item.product.id,
      name: item.product.name,
      price: item.product.price,
      quantity: item.quantity,
      total: item.product.price * item.quantity
    }))

    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`
    const change = paymentMethod === 'cash' ? Math.max(0, amountPaid - orderTotal) : 0

    const order: Order = {
      id: 'ord-' + Date.now().toString(),
      orderNumber,
      createdAt: now.toISOString(),
      items: orderItems,
      subtotal: subtotal.value,
      discountRate: discountRate.value,
      discountAmount: discountAmount.value,
      taxRate: taxRate.value,
      taxAmount: taxAmount.value,
      total: orderTotal,
      paymentMethod,
      orderType: orderType.value,
      customerName: customerName.value.trim() || undefined,
      cashierName: currentCashier.value.name,
      amountPaid: paymentMethod === 'cash' ? amountPaid : orderTotal,
      change,
      exchangeRate: exchangeRate.value
    }

    orders.value.unshift(order)
    selectedReceipt.value = order
    clearCart()

    // Success sound (two ascending chimes)
    playBeep(587.33, 0.1)
    setTimeout(() => playBeep(880, 0.16), 110)
    showToast('Payment Completed', `Order #${orderNumber} processed successfully!`, 'success')

    return { success: true, order }
  }

  // Inventory operations
  function addProduct(newProd: Omit<Product, 'id'>) {
    const id = 'prod-' + Date.now().toString()
    products.value.push({
      ...newProd,
      id
    })
    showToast('Product Created', `Added ${newProd.name} to inventory`, 'success')
  }

  function updateProduct(updated: Product) {
    const idx = products.value.findIndex((p) => p.id === updated.id)
    if (idx !== -1) {
      products.value[idx] = { ...updated }
      showToast('Product Updated', `Saved changes to ${updated.name}`, 'success')
    }
  }

  function deleteProduct(id: string) {
    const prod = products.value.find((p) => p.id === id)
    products.value = products.value.filter((p) => p.id !== id)
    removeFromCart(id)
    if (prod) {
      showToast('Product Deleted', `Removed ${prod.name} from catalog`, 'info')
    }
  }

  // Staff operations
  function addStaff(staff: Omit<StaffMember, 'id'>) {
    const id = 'stf-' + Date.now().toString()
    staffList.value.push({ ...staff, id })
    showToast('Staff Added', `Added ${staff.name} as ${staff.role}`, 'success')
  }

  function updateStaff(staff: StaffMember) {
    const idx = staffList.value.findIndex((s) => s.id === staff.id)
    if (idx !== -1) {
      staffList.value[idx] = { ...staff }
      if (currentCashier.value.id === staff.id) {
        currentCashier.value = { ...staff }
      }
      showToast('Staff Updated', `Updated profile for ${staff.name}`, 'success')
    }
  }

  function deleteStaff(id: string) {
    if (staffList.value.length <= 1) {
      showToast('Action Denied', 'At least one staff member must exist.', 'warning')
      return
    }
    const target = staffList.value.find((s) => s.id === id)
    staffList.value = staffList.value.filter((s) => s.id !== id)
    if (currentCashier.value.id === id && staffList.value[0]) {
      currentCashier.value = staffList.value[0]
    }
    if (target) {
      showToast('Staff Removed', `Removed ${target.name}`, 'info')
    }
  }

  function switchCashier(staff: StaffMember) {
    currentCashier.value = staff
    showToast('Cashier Switched', `Active cashier is now ${staff.name} (${staff.role})`, 'info')
  }

  // Backup & Restore
  function exportDatabaseJSON() {
    const data = {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      storeSettings: storeSettings.value,
      staffList: staffList.value,
      products: products.value,
      orders: orders.value
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `quickpos_backup_${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    showToast('Backup Created', 'Full database downloaded as JSON backup', 'success')
  }

  function importDatabaseJSON(jsonStr: string): boolean {
    try {
      const parsed = JSON.parse(jsonStr)
      if (parsed.products && Array.isArray(parsed.products)) {
        products.value = parsed.products
      }
      if (parsed.orders && Array.isArray(parsed.orders)) {
        orders.value = parsed.orders
      }
      if (parsed.storeSettings) {
        storeSettings.value = { ...DEFAULT_SETTINGS, ...parsed.storeSettings }
      }
      if (parsed.staffList && Array.isArray(parsed.staffList)) {
        staffList.value = parsed.staffList
        if (staffList.value[0]) currentCashier.value = staffList.value[0]
      }
      showToast('Restore Complete', 'System state successfully restored from backup file', 'success')
      return true
    } catch (e) {
      showToast('Import Error', 'Invalid JSON backup format.', 'error')
      return false
    }
  }

  function resetDemoData() {
    products.value = JSON.parse(JSON.stringify(INITIAL_PRODUCTS))
    orders.value = []
    cart.value = []
    discountRate.value = 0
    selectedReceipt.value = null
    customerName.value = ''
    storeSettings.value = { ...DEFAULT_SETTINGS }
    staffList.value = JSON.parse(JSON.stringify(DEFAULT_STAFF))
    currentCashier.value = staffList.value[0] || DEFAULT_STAFF[0]!
    showToast('Demo Reset', 'Restored default demo products, settings and staff', 'info')
  }

  return {
    products,
    categories,
    orders,
    cart,
    activeTab,
    selectedReceipt,
    orderType,
    customerName,
    currentCashier,
    storeSettings,
    staffList,
    discountRate,
    taxRate,
    exchangeRate,
    showDualCurrency,
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    total,
    totalInKHR,
    totalCartItems,
    toasts,
    formatUSD,
    formatKHR,
    formatDual,
    showToast,
    removeToast,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    completeCheckout,
    addProduct,
    updateProduct,
    deleteProduct,
    addStaff,
    updateStaff,
    deleteStaff,
    switchCashier,
    exportDatabaseJSON,
    importDatabaseJSON,
    resetDemoData
  }
}
