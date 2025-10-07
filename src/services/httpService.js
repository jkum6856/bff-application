const axios = require('axios')
const config = require('../config')

class HttpService {
  constructor() {
    // Create axios instance for product microservice
    this.productServiceClient = axios.create({
      baseURL: config.microservices.productService.url,
      timeout: config.microservices.productService.timeout,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    // Create axios instance for cart microservice
    this.cartServiceClient = axios.create({
      baseURL: config.microservices.cartService.url,
      timeout: config.microservices.cartService.timeout,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    // Create axios instance for order microservice
    this.orderServiceClient = axios.create({
      baseURL: config.microservices.orderService.url,
      timeout: config.microservices.orderService.timeout,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    // Create axios instance for user microservice
    this.userServiceClient = axios.create({
      baseURL: config.microservices.userService.url,
      timeout: config.microservices.userService.timeout,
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
        console.error(`Error response from ${error.config.baseURL}${error.config.url}: ${error.response.status}`)
        console.error('Error Data:', JSON.stringify(error.response.data, null, 2))
      } else if (error.request) {
        console.error(`No response from ${error.config.baseURL}${error.config.url}`)
      } else {
        console.error('Request Error:', error.message)
      }
      return Promise.reject(error)
    }

    // Apply interceptors to product service client
    this.productServiceClient.interceptors.request.use(requestInterceptor)
    this.productServiceClient.interceptors.response.use(responseInterceptor, errorInterceptor)

    // Apply interceptors to cart service client
    this.cartServiceClient.interceptors.request.use(requestInterceptor)
    this.cartServiceClient.interceptors.response.use(responseInterceptor, errorInterceptor)

    // Apply interceptors to order service client
    this.orderServiceClient.interceptors.request.use(requestInterceptor)
    this.orderServiceClient.interceptors.response.use(responseInterceptor, errorInterceptor)

    // Apply interceptors to user service client
    this.userServiceClient.interceptors.request.use(requestInterceptor)
    this.userServiceClient.interceptors.response.use(responseInterceptor, errorInterceptor)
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
  
    // Map BFF query parameters to Product Service parameters
    const serviceParams = this.mapProductQueryParams(params)
    const response = await this.get(this.productServiceClient, '/api/v1/products', serviceParams)
    
    // Handle paginated response from Spring Boot
    if (response.content) {
      const result = {
        products: response.content,
        totalCount: response.totalElements,
        totalPages: response.totalPages
      }
      return result
    }
    
    // Fallback for non-paginated response
    return Array.isArray(response) ? response : []
  }

  async getProductById(id) {

    return this.get(this.productServiceClient, `/api/v1/products/${id}`)
  }

  async getProductsByCategory(categoryId, params = {}) {
    const serviceParams = { ...params }
    const response = await this.get(this.productServiceClient, `/api/v1/categories/${categoryId}/products`, serviceParams)
    
    // Handle the expected response format from integration guide
    if (response.products && response.totalCount !== undefined) {
      return response
    }
    
    // Handle paginated response format if returned
    if (response.content) {
      const result = {
        products: response.content,
        totalCount: response.totalElements
      }
      return result
    }
    
    // Fallback for simple array response
    const result = {
      products: Array.isArray(response) ? response : [],
      totalCount: Array.isArray(response) ? response.length : 0
    }
    return result
  }

  async searchProductsByCategory(categoryId, searchQuery, params = {}) {
    
    // Search all products first, without category filter
    const searchParams = {
      q: searchQuery          // Search query only
    }
    
    // Remove limit from backend call since we need to filter first
    const clientLimit = params.limit
    
    const response = await this.get(this.productServiceClient, `/api/v1/products`, searchParams)
    
    // Handle paginated response from Spring Boot
    let allProducts = []
    let totalSearchResults = 0
    
    if (response.content) {
      allProducts = response.content
      totalSearchResults = response.totalElements
    } else if (Array.isArray(response)) {
      allProducts = response
      totalSearchResults = response.length
    } else {
      allProducts = []
      totalSearchResults = 0
    }
    
    
    // Filter products by categoryId in BFF
    const categoryFilteredProducts = allProducts.filter(product => {
      // Handle both string and numeric category IDs
      return product.categoryId == categoryId
    })
    
    
    // Apply client-side limit if specified
    let finalProducts = categoryFilteredProducts
    if (clientLimit && clientLimit > 0) {
      finalProducts = categoryFilteredProducts.slice(0, clientLimit)
    }
    
    const result = {
      products: finalProducts,
      totalCount: categoryFilteredProducts.length // Total matching in category, not limited
    }
    
    return result
  }

  // Category service methods
  async getCategories() {
    const response = await this.get(this.productServiceClient, '/api/v1/categories')
    const result = Array.isArray(response) ? response : response.content || []
    return result
  }

  async getCategoryById(id) {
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
    if (params.q) mapped.q = params.q // Direct mapping for search queries
    if (params.minPrice) mapped.minPrice = params.minPrice
    if (params.maxPrice) mapped.maxPrice = params.maxPrice
    if (params.sortBy) mapped.sortBy = params.sortBy
    if (params.sortOrder) mapped.sortOrder = params.sortOrder
    if (params.page) mapped.page = params.page
    if (params.limit) mapped.size = params.limit // Spring Boot uses 'size' for page size
    if (params.size) mapped.size = params.size // Direct mapping for Spring Boot size parameter
    
    return mapped
  }

  // Cart service methods
  async createCart(userId) {
    try {
      const response = await this.cartServiceClient.post('/api/v1/carts', { userId })
      return response.data
    } catch (error) {
      console.error('❌ Error creating cart:', error.message)
      throw error
    }
  }

  async getCartByUserId(userId) {
    console.log(`🛒 Getting cart for user: ${userId}`)
    try {
      const response = await this.cartServiceClient.get(`/api/v1/carts/${userId}`)
      console.log('✅ Cart retrieved successfully:', response.data)
      return response.data
    } catch (error) {
      if (error.response && error.response.status === 404) {
        console.log('🆕 Cart not found, creating new cart')
        return await this.createCart(userId)
      }
      console.error('❌ Error getting cart:', error.message)
      throw error
    }
  }

  async addItemToCart(userId, productId, quantity) {
    console.log(`🛒 Adding item to cart - userId: ${userId}, productId: ${productId}, quantity: ${quantity}`)
    try {
      const response = await this.cartServiceClient.post(`/api/v1/carts/${userId}/items`, {
        productId,
        quantity
      })
      console.log('✅ Item added to cart successfully:', response.data)
      return response.data
    } catch (error) {
      console.error('❌ Error adding item to cart:', error.message)
      throw error
    }
  }

  async reduceItemByOne(userId, productId) {
    try {
      await this.cartServiceClient.patch(`/api/v1/carts/${userId}/items/${productId}`, )
    } catch (error) {
      console.error('Error reducing item by one in cart:', error.message)
      throw error
    }
  }

  async removeItemFromCart(userId, productId) {
    try {
      await this.cartServiceClient.delete(`/api/v1/carts/${userId}/items/${productId}`, )
      return { success: true }
    } catch (error) {
      console.error('Error removing item from cart:', error.message)
      throw error
    }
  }

  // Product Management Methods
  async createProduct(productData) {
    try {
      const response = await this.productServiceClient.post('/api/v1/products', productData)
      return response.data
    } catch (error) {
      console.error('Error creating product:', error.message)
      throw error
    }
  }

  async updateProduct(productId, updateData) {
    try {
      const response = await this.productServiceClient.put(`/api/v1/products/${productId}`, updateData)
      return response.data
    } catch (error) {
      console.error('Error updating product:', error.message)
      throw error
    }
  }

  async updateProductStatus(productId, updateStatusData) {
    try {
      const response = await this.productServiceClient.patch(`/api/v1/products/${productId}`, updateStatusData)
      return response.data
    }
    catch (error) {
      console.error('Error updating product status:', error.message)
      throw error
    }
  }

  async deleteProduct(productId) {
    try {
      await this.productServiceClient.delete(`/api/v1/products/${productId}`)
      return { success: true }
    } catch (error) {
      console.error('Error deleting product:', error.message)
      throw error
    }
  }

  // Order service methods
  async createOrder(orderData) {
    try {
      const response = await this.orderServiceClient.post('/api/v1/orders', orderData)
      return response.data
    } catch (error) {
      console.error('Error creating order:', error.message)
      throw error
    }
  }

  async getOrderById(orderId) {
    try {
      const response = await this.orderServiceClient.get(`/api/v1/orders/${orderId}`)
      return response.data
    } catch (error) {
      console.error('Error getting order:', error.message)
      throw error
    }
  }

  async getUserOrders(userId, params = {}) {
    try {
      const response = await this.get(this.orderServiceClient, `/api/v1/orders/user/${userId}`, params)
      return response
    } catch (error) {
      console.error('Error getting user orders:', error.message)
      throw error
    }
  }

  async updateProductStock(productId, quantity) {
    try {
      const response = await this.productServiceClient.patch(`/api/v1/products/${productId}/stock`, { quantity })
      return response.data
    } catch (error) {
      console.error('Error updating product stock:', error.message)
      throw error
    }
  }

  // User service methods
  async createUser(userData) {
    try {
      const response = await this.userServiceClient.post('/api/v1/users', userData)
      return response.data
    } catch (error) {
      console.error('Error creating user:', error.message)
      throw error
    }
  }

  async getUserById(userId) {
    try {
      const response = await this.userServiceClient.get(`/api/v1/users/${userId}`)
      return response.data
    } catch (error) {
      console.error('Error getting user:', error.message)
      throw error
    }
  }

  async getUserByEmail(email) {
    try {
      const response = await this.userServiceClient.get(`/api/v1/users/email/${email}`)
      return response.data
    } catch (error) {
      console.error('Error getting user by email:', error.message)
      throw error
    }
  }

  async updateUser(userId, updateData) {
    try {
      const response = await this.userServiceClient.put(`/api/v1/users/${userId}`, updateData)
      return response.data
    } catch (error) {
      console.error('Error updating user:', error.message)
      throw error
    }
  }

  async deleteUser(userId) {
    try {
      await this.userServiceClient.delete(`/api/v1/users/${userId}`)
      return { success: true }
    } catch (error) {
      console.error('Error deleting user:', error.message)
      throw error
    }
  }

  async getAllUsers(params = {}) {
    try {
      const response = await this.get(this.userServiceClient, '/api/v1/users', params)
      return response
    } catch (error) {
      console.error('Error getting all users:', error.message)
      throw error
    }
  }
}

module.exports = new HttpService()