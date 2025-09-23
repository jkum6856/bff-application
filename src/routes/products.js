const express = require('express')
const productService = require('../services/productService')
const { validateQuery, schemas } = require('../middleware/validation')
const { optionalAuth } = require('../middleware/auth')

const router = express.Router()

/**
 * GET /products
 * Get products with role-based filtering and transformation
 */
router.get('/', optionalAuth, validateQuery(schemas.productQuery), async (req, res, next) => {
  try {
    const products = await productService.getProducts(req.query, req.userRole)
    
    res.json({
      success: true,
      data: products,
      count: products.length
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /products/:id
 * Get a single product by ID with role-based filtering
 */
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const productId = parseInt(req.params.id)
    
    if (isNaN(productId)) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Product ID must be a valid number'
        }
      })
    }

    const product = await productService.getProductById(productId, req.userRole)
    
    if (!product) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Product not found or not approved'
        }
      })
    }

    res.json({
      success: true,
      data: product
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router
