const express = require('express')
const router = express.Router()
const cartService = require('../services/cartService')
const { validateQuery, validate, schemas } = require('../middleware/validation')
const { optionalAuth, authenticate } = require('../middleware/auth')

/**
 * @route GET /api/cart/:userId
 * @desc Get cart for a user
 * @access Private (user can only access their own cart)
 */
router.get('/:userId', 
  authenticate,
  async (req, res) => {
    try {
      const userId = req.user.userId
      console.log('Fetching cart for user:', userId)
      console.log('Request params userId:', req.params.userId)
      const cart = await cartService.getCart(userId)
  
      
      res.json({
        data: cart,
        status: 'success'
      })
    } catch (error) {
      console.error('Error getting cart:', error)
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to retrieve cart',
          code: 'CART_RETRIEVAL_ERROR'
        }
      })
    }
  }
)

/**
 * @route POST /api/cart/items
 * @desc Add item to cart
 * @access Private (user can only modify their own cart)
 */
router.post('/items',
  authenticate,
  validate(schemas.addItemToCart, 'body'),
  async (req, res) => {
    try {
      const userId = req.user.userId
      const { productId, quantity } = req.body

      console.log(`Adding item to cart - userId: ${userId}, productId: ${productId}, quantity: ${quantity}`)
      
      const cart = await cartService.addItem(userId, productId, quantity)
      
      res.status(201).json({
        data: cart,
        status: 'success',
        message: 'Item added to cart successfully'
      })
    } catch (error) {
      console.error('Error adding item to cart:', error)
      
      if (error.message.includes('Quantity must be')) {
        return res.status(400).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'INVALID_QUANTITY'
          }
        })
      }
      
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to add item to cart',
          code: 'CART_ADD_ERROR'
        }
      })
    }
  }
)

/**
 * @route DELETE /api/cart/:userId/items/:productId
 * @desc Remove item from cart
 * @access Private (user can only modify their own cart)
 */
router.delete('/items/:productId',
  authenticate,
  validate(schemas.cartItemParams, 'params'),
  async (req, res) => {
    try {
      const userId = req.user.userId
      const { productId } = req.params


      await cartService.removeItem(userId, productId)
      
      res.status(204).send() // No content response as per cart service API
    } catch (error) {
      console.error('Error removing item from cart:', error)
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to remove item from cart',
          code: 'CART_REMOVE_ERROR'
        }
      })
    }
  }
)

/**
 * @route PUT /api/cart/:userId/items/:productId
 * @desc Update item quantity in cart
 * @access Private (user can only modify their own cart)
 * @note This is a convenience endpoint that adds/updates quantity
 */
router.put('/items/:productId',
  authenticate,
  async (req, res) => {
    try {
      const productId = req.params.productId
      const userId = req.user.userId
      const quantity = 1

      // This endpoint acts as an "upsert" - it will add the item with the specified quantity
      const cart = await cartService.reduceItemByOne(userId, productId)
      
      res.json({
        data: cart,
        status: 'success',
        message: 'Item quantity updated successfully'
      })
    } catch (error) {
      console.error('Error updating item in cart:', error)
      
      if (error.message.includes('Quantity must be')) {
        return res.status(400).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'INVALID_QUANTITY'
          }
        })
      }
      
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to update item in cart',
          code: 'CART_UPDATE_ERROR'
        }
      })
    }
  }
)

module.exports = router