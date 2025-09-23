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
      console.log('🔄 ProductService: Getting products with filters:', filters, 'userRole:', userRole)
      const response = await httpService.getProducts(filters)
      
      // Handle different response formats
      let products = []
      if (response.products) {
        products = response.products
        console.log('📦 ProductService: Found products array in response, count:', products.length)
      } else if (Array.isArray(response)) {
        products = response
        console.log('📦 ProductService: Response is array, count:', products.length)
      } else {
        products = []
        console.log('⚠️ ProductService: No products found in response')
      }

      console.log('🔄 ProductService: Raw products before filtering:', JSON.stringify(products.slice(0, 2), null, 2))

      // Apply role-based filtering and transformation
      const filtered = this.applyRoleBasedFiltering(products, userRole)
      console.log('✅ ProductService: Filtered products count:', filtered.length)
      console.log('🔄 ProductService: Sample filtered product:', JSON.stringify(filtered[0], null, 2))
      
      return filtered
    } catch (error) {
      console.error('❌ ProductService: Error fetching products:', error.message)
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
   * Get products by category with optional limit
   */
  async getProductsByCategory(categoryId, userRole = null, limit = null) {
    try {
      const filters = { categoryId }
      if (limit) {
        filters.limit = limit
      }
      
      const response = await httpService.getProductsByCategory(categoryId, filters)
      
      // Handle both array and object response formats
      let products = Array.isArray(response) ? response : response.products || []
      let totalCount = Array.isArray(response) ? response.length : response.totalCount || products.length
      
      // Apply role-based filtering
      const filteredProducts = this.applyRoleBasedFiltering(products, userRole)
      
      return {
        products: filteredProducts,
        totalCount: totalCount
      }
    } catch (error) {
      console.error(`Error fetching products for category ${categoryId}:`, error.message)
      throw error
    }
  }

  /**
   * Search products by category with optional limit
   */
  async searchProductsByCategory(categoryId, searchQuery, userRole = null, limit = null) {
    try {
      console.log(`🔄 ProductService: Searching products in category ${categoryId} with query: "${searchQuery}"`)
      
      const filters = { 
        categoryId,
        q: searchQuery
      }
      if (limit) {
        filters.limit = limit
      }
      
      const response = await httpService.searchProductsByCategory(categoryId, searchQuery, filters)
      
      // Handle different response formats
      let products = []
      let totalCount = 0
      
      if (response.products && response.totalCount !== undefined) {
        products = response.products
        totalCount = response.totalCount
        console.log('📄 ProductService: Category search response format detected')
      } else if (response.content) {
        products = response.content
        totalCount = response.totalElements
        console.log('📄 ProductService: Paginated search response detected')
      } else if (Array.isArray(response)) {
        products = response
        totalCount = response.length
        console.log('📄 ProductService: Array search response detected')
      }
      
      console.log(`📦 ProductService: Found ${products.length} products in search results`)
      console.log('🔄 ProductService: Raw search results before filtering:', JSON.stringify(products.slice(0, 2), null, 2))
      
      // Apply role-based filtering
      const filteredProducts = this.applyRoleBasedFiltering(products, userRole)
      console.log(`✅ ProductService: Filtered search results count: ${filteredProducts.length}`)
      
      return {
        products: filteredProducts,
        totalCount: totalCount
      }
    } catch (error) {
      console.error(`❌ ProductService: Error searching products for category ${categoryId}:`, error.message)
      throw error
    }
  }

  /**
   * Search all products by query with role-based filtering
   * @param {string} searchQuery - Query to search for
   * @param {Object} filters - Additional filters (limit, etc.)
   * @param {string} userRole - Role of the requesting user
   * @returns {Promise<Object>} Search results
   */
  async searchProducts(searchQuery, filters = {}, userRole) {
    try {
      console.log(`[ProductService] Searching all products with query: "${searchQuery}"`);
      console.log(`[ProductService] Filters:`, filters);
      console.log(`[ProductService] User role: ${userRole}`);

      // Get products from backend with search query
      const queryParams = {
        q: searchQuery,
        page: 0,
        size: 100, // Get a larger batch for client-side filtering
        sortBy: filters.sortBy || 'name',
        sortOrder: filters.sortOrder || 'asc'
      };

      console.log(`[ProductService] Backend query params:`, queryParams);
      const backendResponse = await httpService.getProducts(queryParams);
      console.log(`[ProductService] Raw backend response:`, JSON.stringify(backendResponse, null, 2));
      
      let allProducts = backendResponse.products || [];
      console.log(`[ProductService] Backend returned ${allProducts.length} products`);

      // Apply role-based filtering
      const filteredProducts = this.applyRoleBasedFiltering(allProducts, userRole);
      console.log(`[ProductService] After role filtering: ${filteredProducts.length} products`);

      // Apply limit if specified
      let finalProducts = filteredProducts;
      if (filters.limit) {
        finalProducts = filteredProducts.slice(0, parseInt(filters.limit));
        console.log(`[ProductService] Applied limit ${filters.limit}: ${finalProducts.length} products`);
      }

      const result = {
        products: finalProducts,
        total: filteredProducts.length,
        query: searchQuery,
        ...(filters.limit && { limit: parseInt(filters.limit) })
      };

      console.log(`[ProductService] Search result summary:`, {
        totalFound: filteredProducts.length,
        returned: finalProducts.length,
        query: searchQuery
      });

      return result;
    } catch (error) {
      console.error('[ProductService] Error searching products:', error.message);
      throw error;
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
   * - Transform to frontend expected format
   * - Handle backend data structure (APPROVED status, etc.)
   */
  filterForCustomer(products) {
    return products
      .filter(product => product.status === 'APPROVED')
      .map(product => ({
        id: product.id.toString(), // Ensure string ID for frontend
        name: product.name,
        description: product.description,
        price: product.price,
        imageUrl: product.imageUrl,
        categoryId: product.categoryId.toString(), // Ensure string ID
        category: product.category ? {
          id: product.category.id.toString(),
          name: product.category.name,
          description: product.category.description,
          imageUrl: product.category.imageUrl
        } : undefined,
        inStock: product.stockCount > 0,
        brandName: product.brandName,
        supplierInfo: product.supplierInfo ? {
          name: product.supplierInfo.name
        } : undefined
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
      id: product.id.toString(),
      name: product.name,
      categoryId: product.categoryId.toString(),
      price: product.price,
      stockCount: product.stockCount,
      status: product.status,
      description: product.description,
      imageUrl: product.imageUrl,
      brandName: product.brandName,
      supplierInfo: product.supplierInfo,
      createdAt: product.createdAt,
      category: product.category
    }))
  }

  /**
   * Filter products for STEWARD role
   * - All products regardless of status
   * - Full product details including admin fields
   */
  filterForSteward(products) {
    return products.map(product => ({
      ...product,
      id: product.id.toString(),
      categoryId: product.categoryId.toString(),
      inStock: product.stockCount > 0 // Also provide frontend-compatible boolean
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
