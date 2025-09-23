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
      console.log(`Response from ${response.config.baseURL}${response.config.url}: ${response.status}`)
      return response
    }

    // Error interceptor
    const errorInterceptor = (error) => {
      if (error.response) {
        console.error(`Error response from ${error.config.baseURL}${error.config.url}: ${error.response.status}`)
      } else if (error.request) {
        console.error(`No response from ${error.config.baseURL}${error.config.url}`)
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
    return this.get(this.productServiceClient, '/products', params)
  }

  async getProductById(id) {
    return this.get(this.productServiceClient, `/products/${id}`)
  }

  // Category service methods (now using product service)
  async getCategories(params = {}) {
    return this.get(this.productServiceClient, '/categories', params)
  }

  async getCategoryById(id) {
    return this.get(this.productServiceClient, `/categories/${id}`)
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
