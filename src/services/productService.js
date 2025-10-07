const httpService = require('./httpService')
const { USER_ROLES } = require('./authService')

class ProductService {
  /**
   * Get all products with transformation for BFF
   * - Filter based on user role and user identity
   * - Transform data based on user role
   */
  async getProducts(filters = {}, userRole = null, userId = null) {
    console.log('Getting products with filters:', filters, 'userRole:', userRole, 'userId:', userId)
    try {
      const response = await httpService.getProducts(filters)
      
      console.log(`products fetched: ${response}`)
      
      // Just return the raw response from backend - no transformations
      return response
      
      // COMMENTED OUT - Apply role-based filtering and transformations
      // // Check if response is pageable (Spring Boot Page format)
      // if (response && typeof response === 'object' && response.content && Array.isArray(response.content)) {
      //   // Apply role-based filtering and transformation to content only
      //   const filteredContent = this.applyRoleBasedFiltering(response.content, userRole, userId)
      //   
      //   // Return pageable structure with filtered content
      //   return {
      //     content: filteredContent,
      //     pageable: response.pageable,
      //     totalPages: response.totalPages,
      //     totalElements: response.totalElements,
      //     size: response.size,
      //     number: response.number,
      //     first: response.first,
      //     last: response.last,
      //     empty: response.empty,
      //     numberOfElements: filteredContent.length, // Update to reflect filtered count
      //     sort: response.sort
      //   }
      // } else {
      //   // Handle legacy array format
      //   let products = []
      //   if (response.products) {
      //     products = response.products
      //   } else if (Array.isArray(response)) {
      //     products = response
      //   } else {
      //     products = []
      //   }
      // 
      //   // Apply role-based filtering and transformation
      //   const filtered = this.applyRoleBasedFiltering(products, userRole, userId)
      // 
      //   return filtered
      // }
    } catch (error) {
      console.error('❌ ProductService: Error fetching products:', error.message)
      throw error
    }
  }

  /**
   * Get a single product by ID
   */
  async getProductById(id, userRole = null, userId = null) {
    try {
      const product = await httpService.getProductById(id)
      
      if (!product) {
        return null
      }

      // Apply role-based filtering
      const filteredProducts = this.applyRoleBasedFiltering([product], userRole, userId)
      return filteredProducts.length > 0 ? filteredProducts[0] : null
    } catch (error) {
      console.error(`Error fetching product ${id}:`, error.message)
      throw error
    }
  }

  /**
   * Get products by category with optional limit
   */
  async getProductsByCategory(categoryId, userRole = null, limit = null, userId = null) {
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
      const filteredProducts = this.applyRoleBasedFiltering(products, userRole, userId)
      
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
  async searchProductsByCategory(categoryId, searchQuery, userRole = null, limit = null, userId = null) {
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
      const filteredProducts = this.applyRoleBasedFiltering(products, userRole, userId)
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
   * @param {string} userId - User ID for filtering supplier products
   * @returns {Promise<Object>} Search results
   */
  async searchProducts(searchQuery, filters = {}, userRole, userId = null) {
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
      const filteredProducts = this.applyRoleBasedFiltering(allProducts, userRole, userId);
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
  applyRoleBasedFiltering(products, userRole, userId = null) {
    console.log(`Filtering........... ${userRole}`)
    switch (userRole) {
      case USER_ROLES.CUSTOMER:
        return this.filterForCustomer(products)
      
      case USER_ROLES.SUPPLIER:
        return this.filterForSupplier(products, userId)
      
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
        status: product.status, // Include status field for frontend
        category: product.category ? {
          id: product.category.id.toString(),
          name: product.category.name,
          description: product.category.description,
          imageUrl: product.category.imageUrl
        } : undefined,
        inStock: product.stockQuantity > 0,
        brandName: product.brandName,
        supplierInfo: product.supplierInfo ? {
          name: product.supplierInfo.name
        } : undefined
      }))
  }

  /**
   * Filter products for SUPPLIER role
   * - Only their own products (filter by producer_info matching userId)
   * - Show ALL products regardless of status (APPROVED, PENDING, REJECTED)
   * - Show actual stock count
   * - Show status and more details
   */
  filterForSupplier(products, userId) {
    console.log('Filtering supplier products for userId:', userId)
    
    if (!userId) {
      console.log('No userId provided for supplier filtering, returning empty array')
      return []
    }

    return products
      .filter(product => {
        // Handle type mismatch between string and number
        const supplierId =  product.supplierId
        const userIdStr = String(userId)
        const supplierIdStr = String(supplierId)
        
        console.log(`Comparing userId "${userIdStr}" with producer_info "${supplierIdStr}" for product ${product.id}`)
        
        return supplierIdStr === userIdStr
      })
      .map(product => ({
        id: product.id.toString(),
        name: product.name,
        categoryId: product.categoryId.toString(),
        price: product.price,
        stockCount: product.stockQuantity,
        status: product.status,
        description: product.description,
        imageUrl: product.imageUrl,
        brandName: product.brandName,
        supplierId: product.supplierId,
        createdAt: product.createdAt,
        category: product.category,
        comment: product.comment // Include original field for reference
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
      inStock: product.stockQuantity > 0 // Also provide frontend-compatible boolean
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

  /**
   * Create a new product (SUPPLIER only)
   * @param {Object} productData - Product data
   * @returns {Promise<Object>} Created product
   */
  async createProduct(productData) {
    try {
      console.log('🔄 ProductService: Creating product:', productData)
      const product = await httpService.createProduct(productData)
      console.log('✅ ProductService: Product created successfully:', product.id)
      return product
    } catch (error) {
      console.error('❌ ProductService: Error creating product:', error.message)
      throw error
    }
  }

  /**
   * Update an existing product (SUPPLIER for own products, STEWARD for all)
   * @param {string} productId - Product ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} Updated product
   */
  async updateProduct(productId, updateData) {
    try {
      console.log('🔄 ProductService: Updating product:', productId, updateData)
      const product = await httpService.updateProduct(productId, updateData)
      console.log('✅ ProductService: Product updated successfully:', productId)
      return product
    } catch (error) {
      console.error('❌ ProductService: Error updating product:', error.message)
      throw error
    }
  }

  async updateProductStatus(productId, updateStatusData) {
    try {
      console.log('🔄 ProductService: Updating product status:', productId, updateStatusData)
      const product = await httpService.updateProductStatus(productId, updateStatusData)
      return product
    }
    catch (error) {
      console.error('❌ ProductService: Error updating product status:', error.message)
      throw error
    }
  }

  /**
   * Delete a product (SUPPLIER for own products, STEWARD for all)
   * @param {string} productId - Product ID
   * @returns {Promise<void>}
   */
  async deleteProduct(productId) {
    try {
      console.log('🔄 ProductService: Deleting product:', productId)
      await httpService.deleteProduct(productId)
      console.log('✅ ProductService: Product deleted successfully:', productId)
    } catch (error) {
      console.error('❌ ProductService: Error deleting product:', error.message)
      throw error
    }
  }
}

module.exports = new ProductService()
