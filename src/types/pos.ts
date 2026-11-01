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
}

export type PaymentMethod = 'cash' | 'card' | 'qr'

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
  amountPaid: number
  change: number
}

