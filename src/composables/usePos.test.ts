import { beforeEach, describe, expect, it } from 'vitest'
import { usePos } from './usePos'

describe('usePos', () => {
  const pos = usePos()

  beforeEach(() => {
    localStorage.clear()
    pos.resetDemoData()
  })

  it('calculates tax and deducts stock after a successful cash checkout', () => {
    const espresso = pos.products.value.find((product) => product.id === 'prod-1')
    expect(espresso).toBeDefined()

    pos.addToCart(espresso!)
    pos.updateQuantity(espresso!.id, 2)

    expect(pos.subtotal.value).toBe(5)
    expect(pos.taxAmount.value).toBeCloseTo(0.5)
    expect(pos.total.value).toBeCloseTo(5.5)

    const result = pos.completeCheckout('cash', 6)

    expect(result.success).toBe(true)
    expect(result.order?.subtotal).toBe(5)
    expect(result.order?.taxAmount).toBeCloseTo(0.5)
    expect(result.order?.total).toBeCloseTo(5.5)
    expect(result.order?.change).toBeCloseTo(0.5)
    expect(pos.products.value.find((product) => product.id === espresso!.id)?.stock).toBe(43)
    expect(pos.orders.value).toHaveLength(1)
    expect(pos.cart.value).toHaveLength(0)
  })

  it('rejects cash checkout when the amount paid is insufficient', () => {
    const espresso = pos.products.value.find((product) => product.id === 'prod-1')!
    pos.addToCart(espresso)

    const result = pos.completeCheckout('cash', 2)

    expect(result.success).toBe(false)
    expect(result.error).toContain('less than total')
    expect(pos.orders.value).toHaveLength(0)
    expect(pos.products.value.find((product) => product.id === espresso.id)?.stock).toBe(45)
  })

  it('rejects checkout without cart items', () => {
    const result = pos.completeCheckout('card', 0)

    expect(result.success).toBe(false)
    expect(result.error).toBe('Cannot checkout with an empty order')
  })

  it('applies discounts to the taxable amount', () => {
    const espresso = pos.products.value.find((product) => product.id === 'prod-1')!
    pos.discountRate.value = 0.1
    pos.addToCart(espresso)

    expect(pos.subtotal.value).toBe(2.5)
    expect(pos.discountAmount.value).toBeCloseTo(0.25)
    expect(pos.taxableAmount.value).toBeCloseTo(2.25)
    expect(pos.taxAmount.value).toBeCloseTo(0.225)
    expect(pos.total.value).toBeCloseTo(2.475)
  })

  it('clamps cart quantities to available stock', () => {
    const espresso = pos.products.value.find((product) => product.id === 'prod-1')!
    pos.updateProduct({ ...espresso, stock: 1 })
    pos.addToCart(espresso)
    pos.updateQuantity(espresso.id, 5)

    expect(pos.cart.value[0]?.quantity).toBe(1)
  })

  it('creates, updates, and deletes inventory products', () => {
    pos.addProduct({
      name: 'Test Drink',
      category: 'Beverages',
      price: 3,
      stock: 12,
      sku: 'TEST-001',
      icon: '🥤'
    })

    const created = pos.products.value.find((product) => product.sku === 'TEST-001')
    expect(created).toBeDefined()

    pos.updateProduct({ ...created!, name: 'Updated Drink', stock: 8 })
    expect(pos.products.value.find((product) => product.id === created!.id)?.name).toBe(
      'Updated Drink'
    )

    pos.deleteProduct(created!.id)
    expect(pos.products.value.find((product) => product.id === created!.id)).toBeUndefined()
  })
})
