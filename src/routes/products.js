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
    console.log('Products fetched:', products.length)
    res.json({
      data: products,
      status: 'success'
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /products/search
 * Search products across all categories
 */
router.get('/search', optionalAuth, validateQuery(schemas.productSearchQuery), async (req, res, next) => {
  try {
    const searchQuery = req.query.q
    const limit = req.query.limit ? parseInt(req.query.limit) : null
    
    if (!searchQuery) {
      return res.status(400).json({
        status: 'error',
        error: {
          message: 'Search query parameter "q" is required',
          code: 'MISSING_SEARCH_QUERY'
        }
      })
    }
    
    const result = await productService.searchProducts(
      searchQuery, 
      { limit }, 
      req.userRole
    )
    
    res.json({
      data: result.products,
      status: 'success',
      meta: {
        searchQuery: searchQuery,
        totalResults: result.totalCount,
        displayedCount: result.products.length
      }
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
    const productId = req.params.id
    
    const product = await productService.getProductById(productId, req.userRole)
    
    if (!product) {
      return res.status(404).json({
        status: 'error',
        error: {
          message: 'Product not found',
          code: 'PRODUCT_NOT_FOUND'
        }
      })
    }

    res.json({
      data: product,
      status: 'success'
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router
