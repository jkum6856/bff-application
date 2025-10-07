const express = require('express')
const productService = require('../services/productService')
const { validateQuery, validate, schemas } = require('../middleware/validation')
const { optionalAuth, authenticate } = require('../middleware/auth')

const router = express.Router()

/**
 * GET /products
 * Get products with role-based filtering and transformation
 */
router.get('/', optionalAuth, validateQuery(schemas.productQuery), async (req, res, next) => {
  try {
    console.log('Product query parameters...........................................:', req.query)
    console.log('User role:', req.userRole  || 'Guest')
    const result = await productService.getProducts(req.query, req.userRole, req.userId)
    console.log('Products fetched:', result)
    
    // Just return the raw result from service - no additional processing
    res.json({
      data: result,
      status: 'success'
    })
    
    // COMMENTED OUT - Additional pageable structure handling
    // // Check if result is pageable (has content property) or just an array
    // if (result && typeof result === 'object' && result.content && Array.isArray(result.content)) {
    //   // Pageable result - preserve pagination metadata
    //   res.json({
    //     data: {
    //       content: result.content,
    //       pageable: result.pageable,
    //       totalPages: result.totalPages,
    //       totalElements: result.totalElements,
    //       size: result.size,
    //       number: result.number,  
    //       first: result.first,
    //       last: result.last,
    //       empty: result.empty,
    //       numberOfElements: result.numberOfElements,
    //       sort: result.sort
    //     },
    //     status: 'success'
    //   })
    // } else {
    //   // Non-pageable result (array) - backwards compatibility
    //   res.json({
    //     data: result,
    //     status: 'success'
    //   })
    // }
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

/**
 * POST /products
 * Create a new product (SUPPLIER only)
 */
router.post('/', 
  authenticate, 
  validate(schemas.createProduct, 'body'),
  async (req, res, next) => {
    try {
      // Only SUPPLIER can create products
      if (req.userRole !== 'SUPPLIER') {
        return res.status(403).json({
          status: 'error',
          error: {
            message: 'Access denied. Only suppliers can create products.',
            code: 'FORBIDDEN'
          }
        })
      }

      const product = await productService.createProduct(req.body)
      
      res.status(201).json({
        data: product,
        status: 'success',
        message: 'Product created successfully'
      })
    } catch (error) {
      next(error)
    }
  }
)

/**
 * PUT /products/:id
 * Update a product (SUPPLIER for own products, STEWARD for all)
 */
router.put('/:id',
  authenticate,
  validate(schemas.productParams, 'params'),
  validate(schemas.updateProduct, 'body'),
  async (req, res, next) => {
    try {
      const productId = req.params.id
      
      // Only SUPPLIER and STEWARD can update products
      if (req.userRole !== 'SUPPLIER' && req.userRole !== 'STEWARD') {
        return res.status(403).json({
          status: 'error',
          error: {
            message: 'Access denied. Only suppliers and stewards can update products.',
            code: 'FORBIDDEN'
          }
        })
      }

      // TODO: Add logic to check if SUPPLIER owns the product
      // For now, allowing all SUPPLIERS to update any product
      // In production, you'd check: product.supplierId === req.user.userId

      const product = await productService.updateProduct(productId, req.body)
      
      res.json({
        data: product,
        status: 'success',
        message: 'Product updated successfully'
      })
    } catch (error) {
      if (error.response && error.response.status === 404) {
        return res.status(404).json({
          status: 'error',
          error: {
            message: 'Product not found',
            code: 'PRODUCT_NOT_FOUND'
          }
        })
      }
      next(error)
    }
  }
)


router.patch('/:id',
  authenticate,
  validate(schemas.approvalparam, 'body'),
  async (req, res, next) => {
    try {
      const productId = req.params.id
      const updateStatusData = req.body
      console.log('Update status data.............:', updateStatusData)

      // Only STEWARD can approve or reject products
      if (req.userRole !== 'STEWARD') {
        return res.status(403).json({
          status: 'error',
          error: {
            message: 'Access denied. Only stewards can approve or reject products.',
            code: 'FORBIDDEN'
          }
        })
      }

      const product = await productService.updateProductStatus(productId, updateStatusData)

      res.json({
        data: product,
        status: 'success',
        message: 'Product status updated successfully'
      })
    }

    catch (error) {
      if (error.response && error.response.status === 404) {
        return res.status(404).json({
          status: 'error',
          error: {
            message: 'Product not found',
            code: 'PRODUCT_NOT_FOUND'
          }
        })
      }

      next(error)
    }
  }
)

/**
 * DELETE /products/:id
 * Delete a product (SUPPLIER for own products, STEWARD for all)
 */
router.delete('/:id',
  authenticate,
  validate(schemas.productParams, 'params'),
  async (req, res, next) => {
    try {
      const productId = req.params.id
      
      // Only SUPPLIER and STEWARD can delete products
      if (req.userRole !== 'SUPPLIER' && req.userRole !== 'STEWARD') {
        return res.status(403).json({
          status: 'error',
          error: {
            message: 'Access denied. Only suppliers and stewards can delete products.',
            code: 'FORBIDDEN'
          }
        })
      }

      // TODO: Add logic to check if SUPPLIER owns the product
      // For now, allowing all SUPPLIERS to delete any product
      // In production, you'd check: product.supplierId === req.user.userId

      await productService.deleteProduct(productId)
      
      res.status(204).send() // No content response
    } catch (error) {
      if (error.response && error.response.status === 404) {
        return res.status(404).json({
          status: 'error',
          error: {
            message: 'Product not found',
            code: 'PRODUCT_NOT_FOUND'
          }
        })
      }
      next(error)
    }
  }
)

module.exports = router
