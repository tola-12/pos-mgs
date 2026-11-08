export interface Product {
  id: string
  name: string
  category: string
  price: number
  stock: number
  sku: string
  icon: string
}

export interface CartItem {
  product: Product
  quantity: number
  note?: string
}

export type PaymentMethod = 'cash' | 'card' | 'qr'
export type OrderType = 'dine_in' | 'takeaway' | 'delivery'

export interface OrderItem {
  productId: string
  name: string
  price: number
  quantity: number
  total: number
}

export interface Order {
  id: string
  orderNumber: string
  createdAt: string
  items: OrderItem[]
  subtotal: number
  discountRate: number
  discountAmount: number
  taxRate: number
  taxAmount: number
  total: number
  paymentMethod: PaymentMethod
  orderType: OrderType
  customerName?: string
  amountPaid: number
  change: number
  exchangeRate: number
}

export interface ToastMessage {
  id: string
  type: 'success' | 'info' | 'warning' | 'error'
  title: string
  message: string
}
