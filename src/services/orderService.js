const httpService = require('./httpService')
const cartService = require('./cartService')

class OrderService {
  /**
   * Create a new order from user's cart
   * @param {string} userId - User ID
   * @param {Object} orderDetails - Order details (shipping address, etc.)
   * @returns {Promise<Object>} Created order
   */
  async createOrder(userId, orderDetails = {}) {
    try {
      console.log(`[OrderService] Creating order for user: ${userId}`)
      
      // Get user's current cart
      const cart = await cartService.getCart(userId, true)
      
      if (!cart.items || cart.items.length === 0) {
        throw new Error('Cart is empty. Cannot create order.')
      }

      // Prepare order items from cart
      const orderItems = cart.items.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.product.price
      }))

      // Calculate total
      const total = cart.totalPrice

      // Prepare order data
      const orderData = {
        userId,
        items: orderItems,
        total,
        ...orderDetails
      }

      console.log(`[OrderService] Order data prepared:`, {
        userId,
        itemCount: orderItems.length,
        total
      })

      // Create order in backend
      const createdOrder = await httpService.createOrder(orderData)
      
      // Update product stock for each item
      await this.updateProductStocks(orderItems)

      // Clear the cart after successful order creation
      await this.clearCartAfterOrder(userId)

      console.log(`[OrderService] Order created successfully with ID: ${createdOrder.id}`)
      
      return {
        ...createdOrder,
        message: 'Order created successfully'
      }
    } catch (error) {
      console.error('[OrderService] Error creating order:', error.message)
      throw error
    }
  }

  /**
   * Get order by ID
   * @param {string} orderId - Order ID
   * @param {string} userId - User ID (for authorization)
   * @returns {Promise<Object>} Order details
   */
  async getOrderById(orderId, userId) {
    try {
      console.log(`[OrderService] Getting order ${orderId} for user ${userId}`)
      
      const order = await httpService.getOrderById(orderId)
      
      // Verify the order belongs to the requesting user
      if (order.userId !== userId) {
        throw new Error('Unauthorized access to order')
      }

      return this.transformOrderForFrontend(order)
    } catch (error) {
      console.error('[OrderService] Error getting order:', error.message)
      throw error
    }
  }

  /**
   * Get user's order history
   * @param {string} userId - User ID
   * @param {Object} params - Query parameters (page, limit, etc.)
   * @returns {Promise<Object>} Order history
   */
  async getUserOrders(userId, params = {}) {
    try {
      console.log(`[OrderService] Getting orders for user: ${userId}`)
      
      const response = await httpService.getUserOrders(userId, params)
      
      // Handle different response formats
      let orders = []
      let totalCount = 0
      
      if (response.content) {
        // Paginated response
        orders = response.content
        totalCount = response.totalElements
      } else if (Array.isArray(response)) {
        // Simple array response
        orders = response
        totalCount = response.length
      } else if (response.orders) {
        // Custom response format
        orders = response.orders
        totalCount = response.totalCount || orders.length
      }

      // Transform orders for frontend
      const transformedOrders = orders.map(order => this.transformOrderForFrontend(order))

      return {
        orders: transformedOrders,
        totalCount,
        page: params.page || 0,
        size: params.size || 10
      }
    } catch (error) {
      console.error('[OrderService] Error getting user orders:', error.message)
      throw error
    }
  }

  /**
   * Update product stocks after order creation
   * @param {Array} orderItems - Array of order items
   * @returns {Promise<void>}
   */
  async updateProductStocks(orderItems) {
    try {
      console.log(`[OrderService] Updating stock for ${orderItems.length} products`)
      
      const stockUpdates = orderItems.map(async (item) => {
        try {
          // Reduce stock by the ordered quantity (negative quantity for reduction)
          await httpService.updateProductStock(item.productId, -item.quantity)
          console.log(`[OrderService] Stock updated for product ${item.productId}: -${item.quantity}`)
        } catch (error) {
          console.error(`[OrderService] Failed to update stock for product ${item.productId}:`, error.message)
          // Don't throw error here to allow other stock updates to proceed
          // In a production system, you might want to implement compensation logic
        }
      })

      await Promise.allSettled(stockUpdates)
      console.log('[OrderService] Stock updates completed')
    } catch (error) {
      console.error('[OrderService] Error updating product stocks:', error.message)
      // Don't re-throw to avoid rolling back the order
    }
  }

  /**
   * Clear user's cart after successful order creation
   * @param {string} userId - User ID
   * @returns {Promise<void>}
   */
  async clearCartAfterOrder(userId) {
    try {
      console.log(`[OrderService] Clearing cart for user: ${userId}`)
      
      // Get current cart
      const cart = await cartService.getCart(userId, false)
      
      if (cart.items && cart.items.length > 0) {
        // Remove each item from cart
        for (const item of cart.items) {
          await cartService.removeItem(userId, item.productId)
        }
      }
      
      console.log('[OrderService] Cart cleared successfully')
    } catch (error) {
      console.error('[OrderService] Error clearing cart:', error.message)
      // Don't re-throw to avoid affecting the order creation
    }
  }

  /**
   * Transform order data for frontend consumption
   * @param {Object} order - Raw order from backend
   * @returns {Object} Transformed order
   */
  transformOrderForFrontend(order) {
    return {
      id: order.id,
      userId: order.userId,
      items: order.items || [],
      total: order.total,
      status: order.status || 'PENDING',
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      itemCount: order.items ? order.items.length : 0,
      totalQuantity: order.items ? order.items.reduce((sum, item) => sum + item.quantity, 0) : 0
    }
  }
}

module.exports = new OrderService()