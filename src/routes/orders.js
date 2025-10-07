const express = require('express')
const router = express.Router()
const orderService = require('../services/orderService')
const { validate, schemas } = require('../middleware/validation')
const { authenticate } = require('../middleware/auth')

/**
 * @route POST /api/orders
 * @desc Create a new order from user's cart
 * @access Private
 */
router.post('/',
  authenticate,
  validate(schemas.createOrder, 'body'),
  async (req, res) => {
    try {
      const userId = req.user.userId
      const orderDetails = req.body

      console.log(`Creating order for user: ${userId}`)
      
      const order = await orderService.createOrder(userId, orderDetails)
      
      res.status(201).json({
        data: order,
        status: 'success',
        message: 'Order created successfully'
      })
    } catch (error) {
      console.error('Error creating order:', error)
      
      if (error.message.includes('Cart is empty')) {
        return res.status(400).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'EMPTY_CART'
          }
        })
      }
      
      if (error.message.includes('stock')) {
        return res.status(400).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'INSUFFICIENT_STOCK'
          }
        })
      }
      
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to create order',
          code: 'ORDER_CREATION_ERROR'
        }
      })
    }
  }
)

/**
 * @route GET /api/orders/:orderId
 * @desc Get order by ID
 * @access Private (user can only access their own orders)
 */
router.get('/:orderId',
  authenticate,
  validate(schemas.orderParams, 'params'),
  async (req, res) => {
    try {
      const userId = req.user.userId
      const { orderId } = req.params

      console.log(`Getting order ${orderId} for user: ${userId}`)
      
      const order = await orderService.getOrderById(orderId, userId)
      
      res.json({
        data: order,
        status: 'success'
      })
    } catch (error) {
      console.error('Error getting order:', error)
      
      if (error.message.includes('Unauthorized')) {
        return res.status(403).json({
          status: 'error',
          error: {
            message: 'Access denied to this order',
            code: 'UNAUTHORIZED_ACCESS'
          }
        })
      }
      
      if (error.response && error.response.status === 404) {
        return res.status(404).json({
          status: 'error',
          error: {
            message: 'Order not found',
            code: 'ORDER_NOT_FOUND'
          }
        })
      }
      
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to retrieve order',
          code: 'ORDER_RETRIEVAL_ERROR'
        }
      })
    }
  }
)

/**
 * @route GET /api/orders
 * @desc Get user's order history
 * @access Private
 */
router.get('/',
  authenticate,
  validate(schemas.orderQuery, 'query'),
  async (req, res) => {
    try {
      const userId = req.user.userId
      const queryParams = req.query

      console.log(`Getting orders for user: ${userId}`)
      
      const result = await orderService.getUserOrders(userId, queryParams)
      
      res.json({
        data: result,
        status: 'success'
      })
    } catch (error) {
      console.error('Error getting user orders:', error)
      
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to retrieve orders',
          code: 'ORDERS_RETRIEVAL_ERROR'
        }
      })
    }
  }
)

module.exports = router