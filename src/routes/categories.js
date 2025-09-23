const express = require('express')
const categoryService = require('../services/categoryService')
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
      success: true,
      data: categories,
      count: categories.length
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
    const categoryId = parseInt(req.params.id)
    
    if (isNaN(categoryId)) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Category ID must be a valid number'
        }
      })
    }

    const category = await categoryService.getCategoryById(categoryId, req.userRole)
    
    if (!category) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Category not found'
        }
      })
    }

    res.json({
      success: true,
      data: category
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router
