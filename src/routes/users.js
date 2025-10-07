const express = require('express')
const router = express.Router()
const userService = require('../services/userService')
const { validateQuery, validate, schemas } = require('../middleware/validation')
const { authenticate } = require('../middleware/auth')

/**
 * @route POST /api/users
 * @desc Create a new user
 * @access Private (Admin only)
 */
router.post('/',
  authenticate,
  validate(schemas.createUser, 'body'),
  async (req, res) => {
    try {
      const requestingUserId = req.user.userId
      const requestingUserRole = req.user.role
      
      console.log(`Creating user - requestingUser: ${requestingUserId}, role: ${requestingUserRole}`)
      
      const user = await userService.createUser(req.body, requestingUserId, requestingUserRole)
      
      res.status(201).json({
        data: user,
        status: 'success'
      })
    } catch (error) {
      console.error('Error creating user:', error)
      
      if (error.message.includes('permissions') || error.message.includes('Unauthorized')) {
        return res.status(403).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'INSUFFICIENT_PERMISSIONS'
          }
        })
      }
      
      if (error.message.includes('required') || error.message.includes('valid')) {
        return res.status(400).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'VALIDATION_ERROR'
          }
        })
      }
      
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to create user',
          code: 'USER_CREATION_ERROR'
        }
      })
    }
  }
)

/**
 * @route GET /api/users
 * @desc Get all users (Admin only)
 * @access Private (Admin only)
 */
router.get('/',
  authenticate,
  validateQuery(schemas.userQuery),
  async (req, res) => {
    try {
      const requestingUserRole = req.user.role
      
      console.log(`Getting all users - requestingRole: ${requestingUserRole}`)
      
      const result = await userService.getAllUsers(req.query, requestingUserRole)
      
      res.json({
        data: result,
        status: 'success'
      })
    } catch (error) {
      console.error('Error getting users:', error)
      
      if (error.message.includes('administrators')) {
        return res.status(403).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'ADMIN_REQUIRED'
          }
        })
      }
      
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to retrieve users',
          code: 'USER_RETRIEVAL_ERROR'
        }
      })
    }
  }
)

/**
 * @route GET /api/users/:userId
 * @desc Get user by ID
 * @access Private (Own profile or Admin)
 */
router.get('/:userId',
  authenticate,
  validate(schemas.userParams, 'params'),
  async (req, res) => {
    try {
      const { userId } = req.params
      const requestingUserId = req.user.userId
      const requestingUserRole = req.user.role
      
      console.log(`Getting user ${userId} - requestingUser: ${requestingUserId}, role: ${requestingUserRole}`)
      
      const user = await userService.getUserById(userId, requestingUserId, requestingUserRole)
      
      res.json({
        data: user,
        status: 'success'
      })
    } catch (error) {
      console.error('Error getting user:', error)
      
      if (error.message.includes('Unauthorized')) {
        return res.status(403).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'UNAUTHORIZED_ACCESS'
          }
        })
      }
      
      if (error.message.includes('not found')) {
        return res.status(404).json({
          status: 'error',
          error: {
            message: 'User not found',
            code: 'USER_NOT_FOUND'
          }
        })
      }
      
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to retrieve user',
          code: 'USER_RETRIEVAL_ERROR'
        }
      })
    }
  }
)

/**
 * @route GET /api/users/email/:email
 * @desc Get user by email (Admin only)
 * @access Private (Admin only)
 */
router.get('/email/:email',
  authenticate,
  validate(schemas.userEmailParams, 'params'),
  async (req, res) => {
    try {
      const { email } = req.params
      const requestingUserRole = req.user.role
      
      console.log(`Getting user by email ${email} - requestingRole: ${requestingUserRole}`)
      
      const user = await userService.getUserByEmail(email, requestingUserRole)
      
      res.json({
        data: user,
        status: 'success'
      })
    } catch (error) {
      console.error('Error getting user by email:', error)
      
      if (error.message.includes('not found')) {
        return res.status(404).json({
          status: 'error',
          error: {
            message: 'User not found',
            code: 'USER_NOT_FOUND'
          }
        })
      }
      
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to retrieve user',
          code: 'USER_RETRIEVAL_ERROR'
        }
      })
    }
  }
)

/**
 * @route PUT /api/users/:userId
 * @desc Update user
 * @access Private (Own profile or Admin)
 */
router.put('/:userId',
  authenticate,
  validate(schemas.userParams, 'params'),
  validate(schemas.updateUser, 'body'),
  async (req, res) => {
    try {
      const { userId } = req.params
      const requestingUserId = req.user.userId
      const requestingUserRole = req.user.role
      
      console.log(`Updating user ${userId} - requestingUser: ${requestingUserId}, role: ${requestingUserRole}`)
      
      const user = await userService.updateUser(userId, req.body, requestingUserId, requestingUserRole)
      
      res.json({
        data: user,
        status: 'success',
        message: 'User updated successfully'
      })
    } catch (error) {
      console.error('Error updating user:', error)
      
      if (error.message.includes('Unauthorized')) {
        return res.status(403).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'UNAUTHORIZED_ACCESS'
          }
        })
      }
      
      if (error.message.includes('permissions')) {
        return res.status(403).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'INSUFFICIENT_PERMISSIONS'
          }
        })
      }
      
      if (error.message.includes('valid') || error.message.includes('empty')) {
        return res.status(400).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'VALIDATION_ERROR'
          }
        })
      }
      
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to update user',
          code: 'USER_UPDATE_ERROR'
        }
      })
    }
  }
)

/**
 * @route DELETE /api/users/:userId
 * @desc Delete user (Admin only)
 * @access Private (Admin only)
 */
router.delete('/:userId',
  authenticate,
  validate(schemas.userParams, 'params'),
  async (req, res) => {
    try {
      const { userId } = req.params
      const requestingUserId = req.user.userId
      const requestingUserRole = req.user.role
      
      console.log(`Deleting user ${userId} - requestingUser: ${requestingUserId}, role: ${requestingUserRole}`)
      
      const result = await userService.deleteUser(userId, requestingUserId, requestingUserRole)
      
      res.json({
        data: result,
        status: 'success'
      })
    } catch (error) {
      console.error('Error deleting user:', error)
      
      if (error.message.includes('administrators') || error.message.includes('delete your own')) {
        return res.status(403).json({
          status: 'error',
          error: {
            message: error.message,
            code: 'FORBIDDEN_ACTION'
          }
        })
      }
      
      res.status(500).json({
        status: 'error',
        error: {
          message: 'Failed to delete user',
          code: 'USER_DELETE_ERROR'
        }
      })
    }
  }
)

module.exports = router