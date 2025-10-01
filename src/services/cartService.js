const httpService = require('./httpService')
const productService = require('./productService')

class CartService {
  /**
   * Get cart for a user (creates one if doesn't exist)
   * @param {string} userId - User ID
   * @param {boolean} includeProductDetails - Whether to include full product details
   * @returns {Promise<Object>} Cart object
   */
  async getCart(userId, includeProductDetails = true) {
    try {
      console.log(`[CartService] Getting cart for user: ${userId}`)
      const cart = await httpService.getCartByUserId(userId)
      
      // // Enhance cart with product details if requested
      let enhancedCart = cart
      if (includeProductDetails && cart.items && cart.items.length > 0) {
        enhancedCart = await this.enrichCartWithProductDetails(cart)
      }
      
      // Transform cart for frontend
      const transformedCart = this.transformCartForFrontend(enhancedCart)
      console.log(`[CartService] Cart retrieved successfully for user ${userId}:`, {
        cartId: transformedCart.id,
        itemCount: transformedCart.items.length
      })
      
      return transformedCart
    } catch (error) {
      console.error('[CartService] Error getting cart:', error.message)
      throw error
    }
  }

  
  async addItem(userId, productId, quantity) {
    try {
      console.log(`[CartService] Adding item to cart - userId: ${userId}, productId: ${productId}, quantity: ${quantity}`)
      
      // Validate quantity
      if (quantity <= 0) {
        throw new Error('Quantity must be a positive integer')
      }

      const cart = await httpService.addItemToCart(userId, productId, quantity)
      
      // // Enrich with product details
      const enhancedCart = await this.enrichCartWithProductDetails(cart)
      const transformedCart = this.transformCartForFrontend(enhancedCart)
      
      // console.log(`[CartService] Item added successfully - cart now has ${transformedCart.items.length} items`)
      return transformedCart
    } catch (error) {
      console.error('[CartService] Error adding item to cart:', error.message)
      throw error
    }
  }

  async reduceItemByOne(userId, productId) {
    try {
      const cart = await httpService.reduceItemByOne(userId, productId)
    } catch (error) {
      console.error('[CartService] Error reducing item by one in cart:', error.message)
      throw error
    }
 }

  /**
   * Remove item from cart
   * @param {string} userId - User ID
   * @param {string} productId - Product ID
   * @returns {Promise<Object>} Success response
   */
  async removeItem(userId, productId) {
    try {
      console.log(`[CartService] Removing item from cart - userId: ${userId}, productId: ${productId}`)
      
      const result = await httpService.removeItemFromCart(userId, productId)
      console.log('[CartService] Item removed successfully')
      
      return result
    } catch (error) {
      console.error('[CartService] Error removing item from cart:', error.message)
      throw error
    }
  }

  /**
   * Transform cart data for frontend consumption
   * @param {Object} cart - Raw cart from backend
   * @returns {Object} Transformed cart
   */
  transformCartForFrontend(cart) {
    const totalQuantity = cart.items ? cart.items.reduce((sum, item) => sum + item.quantity, 0) : 0
    const totalPrice = cart.items ? cart.items.reduce((sum, item) => {
      if (item.product && item.product.price) {
        return sum + (item.quantity * item.product.price)
      }
      return sum
    }, 0) : 0

    return {
      id: cart.id,
      userId: cart.userId,
      items: cart.items || [],
      itemCount: cart.items ? cart.items.length : 0,
      totalQuantity,
      totalPrice: parseFloat(totalPrice.toFixed(2))
    }
  }

  /**
   * Enrich cart items with full product details
   * @param {Object} cart - Cart object with basic item info
   * @returns {Promise<Object>} Cart with enriched product details
   */
  async enrichCartWithProductDetails(cart) {
    if (!cart.items || cart.items.length === 0) {
      return cart
    }

    try {
      console.log(`[CartService] Enriching cart with product details for ${cart.items.length} items`)
      
      // Get product details for all items in parallel
      const productPromises = cart.items.map(async (item) => {
        try {
          const product = await productService.getProductById(item.productId)
          return {
            ...item,
            product: {
              id: product.id,
              name: product.name,
              description: product.description,
              price: product.price,
              imageUrl: product.imageUrl,
              brandName: product.brandName,
              category: product.category
            }
          }
        } catch (error) {
          console.warn(`[CartService] Could not fetch details for product ${item.productId}:`, error.message)
          return {
            ...item,
            product: {
              id: item.productId,
              name: 'Product Not Found',
              price: 0,
              error: 'Product details unavailable'
            }
          }
        }
      })

      const enrichedItems = await Promise.all(productPromises)
      
      return {
        ...cart,
        items: enrichedItems
      }
    } catch (error) {
      console.error('[CartService] Error enriching cart with product details:', error.message)
      // Return original cart if enrichment fails
      return cart
    }
  }
}

module.exports = new CartService()