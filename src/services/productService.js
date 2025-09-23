const httpService = require('./httpService')
const { USER_ROLES } = require('./authService')

class ProductService {
  /**
   * Get all products with transformation for BFF
   * - Filter based on user role
   * - Transform data based on user role
   */
  async getProducts(filters = {}, userRole = null) {
    try {
      const products = await httpService.getProducts(filters)
      
      if (!products || !Array.isArray(products)) {
        return []
      }

      // Apply role-based filtering and transformation
      return this.applyRoleBasedFiltering(products, userRole)
    } catch (error) {
      console.error('Error fetching products:', error.message)
      throw error
    }
  }

  /**
   * Get a single product by ID
   */
  async getProductById(id, userRole = null) {
    try {
      const product = await httpService.getProductById(id)
      
      if (!product) {
        return null
      }

      // Apply role-based filtering
      const filteredProducts = this.applyRoleBasedFiltering([product], userRole)
      return filteredProducts.length > 0 ? filteredProducts[0] : null
    } catch (error) {
      console.error(`Error fetching product ${id}:`, error.message)
      throw error
    }
  }

  /**
   * Apply role-based filtering and transformation
   */
  applyRoleBasedFiltering(products, userRole) {
    switch (userRole) {
      case USER_ROLES.CUSTOMER:
        return this.filterForCustomer(products)
      
      case USER_ROLES.SUPPLIER:
        return this.filterForSupplier(products)
      
      case USER_ROLES.STEWARD:
        return this.filterForSteward(products)
      
      default:
        // No authentication - return customer view
        return this.filterForCustomer(products)
    }
  }

  /**
   * Filter products for CUSTOMER role
   * - Only approved products
   * - Transform stock count to low/high
   * - Hide sensitive data
   */
  filterForCustomer(products) {
    return products
      .filter(product => product.status === 'approved')
      .map(product => ({
        id: product.id,
        name: product.name,
        categoryId: product.categoryId,
        price: product.price,
        stock: this.transformStockCount(product.stockCount),
        description: product.description,
        imageUrl: product.imageUrl
      }))
  }

  /**
   * Filter products for SUPPLIER role
   * - Only their own products (would need supplierId in real app)
   * - Show actual stock count
   * - Show status and more details
   */
  filterForSupplier(products) {
    // In real implementation, filter by supplierId
    return products.map(product => ({
      id: product.id,
      name: product.name,
      categoryId: product.categoryId,
      price: product.price,
      stockCount: product.stockCount,
      status: product.status,
      description: product.description,
      imageUrl: product.imageUrl,
      supplierId: product.supplierId,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt
    }))
  }

  /**
   * Filter products for STEWARD role
   * - All products regardless of status
   * - Full product details including admin fields
   */
  filterForSteward(products) {
    return products.map(product => ({
      ...product, // Return all fields
      stock: this.transformStockCount(product.stockCount) // Also provide transformed stock
    }))
  }

  /**
   * Transform stock count to stock level
   * @param {number} stockCount - Raw stock count
   * @returns {string} - 'low' or 'high'
   */
  transformStockCount(stockCount) {
    // Define threshold for low/high stock
    const LOW_STOCK_THRESHOLD = 10
    return stockCount <= LOW_STOCK_THRESHOLD ? 'low' : 'high'
  }
}

module.exports = new ProductService()
