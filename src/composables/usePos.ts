import { ref, computed, watch } from 'vue'
import type { Product, CartItem, Order, PaymentMethod, OrderItem } from '../types/pos'
import { INITIAL_PRODUCTS } from '../data/initialData'

const STORAGE_KEY_PRODUCTS = 'pos_products_data_v1'
const STORAGE_KEY_ORDERS = 'pos_orders_data_v1'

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
const cart = ref<CartItem[]>([])
const activeTab = ref<'register' | 'products' | 'sales'>('register')
const selectedReceipt = ref<Order | null>(null)

// Configurable rates
const discountRate = ref<number>(0)
const taxRate = ref<number>(0.1) // 10% standard VAT / sales tax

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

  const totalCartItems = computed(() => {
    return cart.value.reduce((sum, item) => sum + item.quantity, 0)
  })

  // Cart operations
  function addToCart(product: Product) {
    if (product.stock <= 0) return

    const existing = cart.value.find((item) => item.product.id === product.id)
    if (existing) {
      if (existing.quantity < product.stock) {
        existing.quantity += 1
      }
    } else {
      cart.value.push({
        product: { ...product },
        quantity: 1
      })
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
    } else {
      item.quantity = maxStock
    }
  }

  function removeFromCart(productId: string) {
    const index = cart.value.findIndex((i) => i.product.id === productId)
    if (index !== -1) {
      cart.value.splice(index, 1)
    }
  }

  function clearCart() {
    cart.value = []
    discountRate.value = 0
  }

  // Checkout
  function completeCheckout(
    paymentMethod: PaymentMethod,
    amountPaid: number
  ): { success: boolean; error?: string; order?: Order } {
    if (cart.value.length === 0) {
      return { success: false, error: 'Cart is empty' }
    }

    const orderTotal = total.value
    if (paymentMethod === 'cash' && amountPaid < orderTotal) {
      return { success: false, error: 'Cash amount paid is less than total' }
    }

    // Verify stock availability
    for (const item of cart.value) {
      const prod = products.value.find((p) => p.id === item.product.id)
      if (!prod || prod.stock < item.quantity) {
        return {
          success: false,
          error: `Insufficient stock for ${item.product.name}. Available: ${prod?.stock ?? 0}`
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
      amountPaid: paymentMethod === 'cash' ? amountPaid : orderTotal,
      change
    }

    orders.value.unshift(order)
    selectedReceipt.value = order
    clearCart()

    return { success: true, order }
  }

  // Inventory operations
  function addProduct(newProd: Omit<Product, 'id'>) {
    const id = 'prod-' + Date.now().toString()
    products.value.push({
      ...newProd,
      id
    })
  }

  function updateProduct(updated: Product) {
    const idx = products.value.findIndex((p) => p.id === updated.id)
    if (idx !== -1) {
      products.value[idx] = { ...updated }
    }
  }

  function deleteProduct(id: string) {
    products.value = products.value.filter((p) => p.id !== id)
    // Remove from cart if present
    removeFromCart(id)
  }

  function resetDemoData() {
    products.value = JSON.parse(JSON.stringify(INITIAL_PRODUCTS))
    orders.value = []
    cart.value = []
    discountRate.value = 0
    selectedReceipt.value = null
  }

  return {
    products,
    categories,
    orders,
    cart,
    activeTab,
    selectedReceipt,
    discountRate,
    taxRate,
    subtotal,
    discountAmount,
    taxAmount,
    total,
    totalCartItems,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    completeCheckout,
    addProduct,
    updateProduct,
    deleteProduct,
    resetDemoData
  }
}

