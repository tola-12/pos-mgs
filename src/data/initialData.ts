import type { Product } from '../types/pos'

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    sku: 'BV-001',
    name: 'Espresso',
    category: 'Beverages',
    price: 2.5,
    stock: 45,
    icon: '☕'
  },
  {
    id: 'prod-2',
    sku: 'BV-002',
    name: 'Iced Caramel Latte',
    category: 'Beverages',
    price: 4.25,
    stock: 30,
    icon: '🧋'
  },
  {
    id: 'prod-3',
    sku: 'BV-003',
    name: 'Matcha Green Tea',
    category: 'Beverages',
    price: 3.75,
    stock: 25,
    icon: '🍵'
  },
  {
    id: 'prod-4',
    sku: 'BV-004',
    name: 'Fresh Orange Juice',
    category: 'Beverages',
    price: 3.5,
    stock: 18,
    icon: '🍊'
  },
  {
    id: 'prod-5',
    sku: 'FD-001',
    name: 'Classic Cheeseburger',
    category: 'Food',
    price: 6.5,
    stock: 20,
    icon: '🍔'
  },
  {
    id: 'prod-6',
    sku: 'FD-002',
    name: 'Crispy Chicken Wrap',
    category: 'Food',
    price: 5.75,
    stock: 15,
    icon: '🌯'
  },
  {
    id: 'prod-7',
    sku: 'FD-003',
    name: 'Pepperoni Pizza Slice',
    category: 'Food',
    price: 4.0,
    stock: 12,
    icon: '🍕'
  },
  {
    id: 'prod-8',
    sku: 'FD-004',
    name: 'Club Sandwich',
    category: 'Food',
    price: 5.25,
    stock: 16,
    icon: '🥪'
  },
  {
    id: 'prod-9',
    sku: 'SN-001',
    name: 'French Fries',
    category: 'Snacks',
    price: 2.75,
    stock: 40,
    icon: '🍟'
  },
  {
    id: 'prod-10',
    sku: 'SN-002',
    name: 'Crispy Onion Rings',
    category: 'Snacks',
    price: 3.25,
    stock: 22,
    icon: '🧅'
  },
  {
    id: 'prod-11',
    sku: 'SN-003',
    name: 'Cheese Nachos',
    category: 'Snacks',
    price: 4.5,
    stock: 14,
    icon: '🧀'
  },
  {
    id: 'prod-12',
    sku: 'DS-001',
    name: 'Chocolate Lava Cake',
    category: 'Desserts',
    price: 4.75,
    stock: 15,
    icon: '🍫'
  },
  {
    id: 'prod-13',
    sku: 'DS-002',
    name: 'Strawberry Cheesecake',
    category: 'Desserts',
    price: 5.0,
    stock: 10,
    icon: '🍰'
  },
  {
    id: 'prod-14',
    sku: 'DS-003',
    name: 'Vanilla Sundae',
    category: 'Desserts',
    price: 3.0,
    stock: 20,
    icon: '🍨'
  }
]

