const express = require('express')
const categoryService = require('../services/categoryService')
const productService = require('../services/productService')
const { validateQuery, schemas } = require('../middleware/validation')
const { optionalAuth } = require('../middleware/auth')

const router = express.Router()

/**
 * GET /categories
 * Get all categories with role-based filtering
 */
router.get('/', optionalAuth, validateQuery(schemas.categoryQuery), async (req, res, next) => {
  try {
    const categories = await categoryService.getCategories(req.query, req.userRole)
    
    res.json({
      data: categories,
      status: 'success'
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /categories/:categoryId/products
 * Get products by category (with optional limit for homepage preview)
 */
router.get('/:categoryId/products', optionalAuth, validateQuery(schemas.categoryProductsQuery), async (req, res, next) => {
  try {
    const categoryId = req.params.categoryId
    const limit = req.query.limit ? parseInt(req.query.limit) : null
    
    const result = await productService.getProductsByCategory(categoryId, req.userRole, limit)
    
    if (limit && limit <= 5) {
      // Homepage preview mode - include meta information
      const category = await categoryService.getCategoryById(categoryId, req.userRole)
      
      res.json({
        data: result.products,
        status: 'success',
        meta: {
          categoryName: category ? category.name : 'Unknown Category',
          totalProducts: result.totalCount,
          displayedCount: result.products.length,
          hasMore: result.totalCount > result.products.length
        }
      })
    } else {
      // Full list mode
      res.json({
        data: result.products,
        status: 'success'
      })
    }
  } catch (error) {
    next(error)
  }
})

/**
 * GET /categories/:categoryId/products/search
 * Search products within a specific category
 */
router.get('/:categoryId/products/search', optionalAuth, validateQuery(schemas.categoryProductSearchQuery), async (req, res, next) => {
  try {
    const categoryId = req.params.categoryId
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
    
    const result = await productService.searchProductsByCategory(categoryId, searchQuery, req.userRole, limit)
    
    // Get category info for response
    const category = await categoryService.getCategoryById(categoryId, req.userRole)
    
    res.json({
      data: result.products,
      status: 'success',
      meta: {
        categoryName: category ? category.name : 'Unknown Category',
        searchQuery: searchQuery,
        totalResults: result.totalCount,
        displayedCount: result.products.length,
        categoryId: categoryId
      }
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /categories/:id
 * Get a single category by ID with role-based filtering
 */
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const categoryId = req.params.id
    
    const category = await categoryService.getCategoryById(categoryId, req.userRole)
    
    if (!category) {
      return res.status(404).json({
        status: 'error',
        error: {
          message: 'Category not found',
          code: 'CATEGORY_NOT_FOUND'
        }
      })
    }

    res.json({
      data: category,
      status: 'success'
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router
