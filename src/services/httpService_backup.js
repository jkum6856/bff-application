const axios = require('axios')
const config = require('../config')

class HttpService {
  constructor() {
    // Create    // Search all products first, without category filter
    const searchParams = {
      q: searchQuery,          // Search query only
      ...params                // Include any additional params like limit, but we'll handle limit after filtering
    }
    
    // Remove limit from backend call since we need to filter first
    const clientLimit = searchParams.limit
    delete searchParams.limit
    
    console.log('🔄 Search params for products endpoint (no category filter):', searchParams)e for product microservice
    this.productServiceClient = axios.create({
      baseURL: config.microservices.productService.url,
      timeout: config.microservices.productService.timeout,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    // Add request/response interceptors for logging
    this.setupInterceptors()
  }

  setupInterceptors() {
    // Request interceptor
    const requestInterceptor = (config) => {
      console.log(`Making request to: ${config.baseURL}${config.url}`)
      return config
    }

    // Response interceptor
    const responseInterceptor = (response) => {
      console.log(`✅ Response from ${response.config.baseURL}${response.config.url}: ${response.status}`)
      console.log('📊 Response Data:', JSON.stringify(response.data, null, 2))
      return response
    }

    // Error interceptor
    const errorInterceptor = (error) => {
      if (error.response) {
        console.error(`❌ Error response from ${error.config.baseURL}${error.config.url}: ${error.response.status}`)
        console.error('💥 Error Data:', JSON.stringify(error.response.data, null, 2))
      } else if (error.request) {
        console.error(`🚫 No response from ${error.config.baseURL}${error.config.url}`)
      } else {
        console.error('⚠️ Request Error:', error.message)
      }
      return Promise.reject(error)
    }

    // Apply interceptors to product service client
    this.productServiceClient.interceptors.request.use(requestInterceptor)
    this.productServiceClient.interceptors.response.use(responseInterceptor, errorInterceptor)
  }

  async get(client, endpoint, params = {}) {
    try {
      const response = await client.get(endpoint, { params })
      return response.data
    } catch (error) {
      throw error
    }
  }

  // Product service methods
  async getProducts(params = {}) {
    console.log('🔄 Getting products with params:', params)
    // Map BFF query parameters to Product Service parameters
    const serviceParams = this.mapProductQueryParams(params)
    console.log('🔄 Mapped service params:', serviceParams)
    const response = await this.get(this.productServiceClient, '/api/v1/products', serviceParams)
    
    // Handle paginated response from Spring Boot
    if (response.content) {
      console.log('📄 Paginated response detected, extracting content')
      const result = {
        products: response.content,
        totalCount: response.totalElements,
        totalPages: response.totalPages
      }
      console.log('🔄 Processed products result:', JSON.stringify(result, null, 2))
      return result
    }
    
    // Fallback for non-paginated response
    console.log('📄 Non-paginated response, returning as-is')
    return Array.isArray(response) ? response : []
  }

  async getProductById(id) {
    console.log(`🔄 Getting product by ID: ${id}`)
    return this.get(this.productServiceClient, `/api/v1/products/${id}`)
  }

  async getProductsByCategory(categoryId, params = {}) {
    console.log(`🔄 Getting products for category ${categoryId} with params:`, params)
    const serviceParams = { ...params }
    const response = await this.get(this.productServiceClient, `/api/v1/categories/${categoryId}/products`, serviceParams)
    
    // Handle the expected response format from integration guide
    if (response.products && response.totalCount !== undefined) {
      console.log('📄 Category products response format detected')
      return response
    }
    
    // Handle paginated response format if returned
    if (response.content) {
      console.log('📄 Paginated category products response detected')
      const result = {
        products: response.content,
        totalCount: response.totalElements
      }
      console.log('🔄 Processed category products result:', JSON.stringify(result, null, 2))
      return result
    }
    
    // Fallback for simple array response
    console.log('📄 Simple array response for category products')
    const result = {
      products: Array.isArray(response) ? response : [],
      totalCount: Array.isArray(response) ? response.length : 0
    }
    console.log('🔄 Fallback category products result:', JSON.stringify(result, null, 2))
    return result
  }

  async searchProductsByCategory(categoryId, searchQuery, params = {}) {
    console.log(`🔄 Searching products in category ${categoryId} with query: "${searchQuery}" and params:`, params)
    
    // Use the existing products endpoint with category and search filters
    const searchParams = {
      categoryId: categoryId,  // Filter by category
      q: searchQuery,          // Search query
      ...params                // Include any additional params like limit
    }
    
    // Map limit to size for Spring Boot pagination
    if (searchParams.limit) {
      searchParams.size = searchParams.limit
      delete searchParams.limit
    }
    
    console.log('� Mapped search params for products endpoint:', searchParams)
    const response = await this.get(this.productServiceClient, `/api/v1/products`, searchParams)
    
    // Handle paginated response from Spring Boot
    if (response.content) {
      console.log('📄 Paginated search response detected')
      const result = {
        products: response.content,
        totalCount: response.totalElements
      }
      console.log('🔄 Processed search result:', JSON.stringify(result, null, 2))
      return result
    }
    
    // Fallback for simple array response
    console.log('📄 Simple array response for search')
    const result = {
      products: Array.isArray(response) ? response : [],
      totalCount: Array.isArray(response) ? response.length : 0
    }
    console.log('🔄 Fallback search result:', JSON.stringify(result, null, 2))
    return result
  }

  // Category service methods
  async getCategories(params = {}) {
    console.log('🔄 Getting categories with params:', params)
    const response = await this.get(this.productServiceClient, '/api/v1/categories', params)
    const result = Array.isArray(response) ? response : response.content || []
    console.log('🔄 Processed categories result:', JSON.stringify(result, null, 2))
    return result
  }

  async getCategoryById(id) {
    console.log(`🔄 Getting category by ID: ${id}`)
    return this.get(this.productServiceClient, `/api/v1/categories/${id}`)
  }

  /**
   * Map BFF query parameters to Product Service expected parameters
   */
  mapProductQueryParams(params) {
    const mapped = {}
    
    // Map parameter names
    if (params.category) mapped.categoryId = params.category
    if (params.search) mapped.q = params.search
    if (params.minPrice) mapped.minPrice = params.minPrice
    if (params.maxPrice) mapped.maxPrice = params.maxPrice
    if (params.sortBy) mapped.sortBy = params.sortBy
    if (params.sortOrder) mapped.sortOrder = params.sortOrder
    if (params.page) mapped.page = params.page
    if (params.limit) mapped.size = params.limit // Spring Boot uses 'size' for page size
    
    return mapped
  }

  // Cart service methods (using product service)
  async getCartByUserId(userId) {
    return this.get(this.productServiceClient, `/carts/user/${userId}`)
  }

  async addToCart(cartData) {
    try {
      const response = await this.productServiceClient.post('/carts/items', cartData)
      return response.data
    } catch (error) {
      throw error
    }
  }

  async updateCartItem(itemId, updateData) {
    try {
      const response = await this.productServiceClient.put(`/carts/items/${itemId}`, updateData)
      return response.data
    } catch (error) {
      throw error
    }
  }

  async removeCartItem(itemId, userId) {
    try {
      const response = await this.productServiceClient.delete(`/carts/items/${itemId}`, {
        data: { userId }
      })
      return response.data
    } catch (error) {
      throw error
    }
  }

  async clearCartByUserId(userId) {
    try {
      const response = await this.productServiceClient.delete(`/carts/user/${userId}`)
      return response.data
    } catch (error) {
      throw error
    }
  }

  async removeCartItem(itemId, userId) {
    try {
      const response = await this.productServiceClient.delete(`/carts/items/${itemId}`, {
        data: { userId }
      })
      return response.data
    } catch (error) {
      throw error
    }
  }

  async clearCartByUserId(userId) {
    try {
      const response = await this.productServiceClient.delete(`/carts/user/${userId}`)
      return response.data
    } catch (error) {
      throw error
    }
  }
}

module.exports = new HttpService()
