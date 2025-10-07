const express = require('express')

const router = express.Router()

/**
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Shop BFF is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  })
})

/**
 * API information endpoint
 */
router.get('/info', (req, res) => {
  res.json({
    success: true,
    data: {
      name: 'Shop BFF',
      description: 'Backend for Frontend service for Shop application',
      version: '1.0.0',
      endpoints: {
        products: '/api/products',
        categories: '/api/categories',
        cart: '/api/cart',
        orders: '/api/orders',
        users: '/api/users',
        auth: '/api/auth',
        health: '/api/health',
        info: '/api/info'
      }
    }
  })
})

module.exports = router
