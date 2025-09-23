const express = require('express')
const Joi = require('joi')
const { AuthService, USER_ROLES } = require('../services/authService')
const { authenticate } = require('../middleware/auth')
const { validate } = require('../middleware/validation')

const router = express.Router()

// Validation schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  firstName: Joi.string().min(2).max(50).required(),
  lastName: Joi.string().min(2).max(50).required(),
  role: Joi.string().valid(...Object.values(USER_ROLES)).default(USER_ROLES.CUSTOMER),
  companyName: Joi.string().min(2).max(100).when('role', {
    is: USER_ROLES.SUPPLIER,
    then: Joi.required(),
    otherwise: Joi.optional()
  })
})

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
})

const updateProfileSchema = Joi.object({
  firstName: Joi.string().min(2).max(50).optional(),
  lastName: Joi.string().min(2).max(50).optional(),
  companyName: Joi.string().min(2).max(100).optional()
})

/**
 * @route POST /api/auth/register
 * @desc Register a new user
 * @access Public
 */
router.post('/register', validate(registerSchema), async (req, res, next) => {
  try {
    const result = await AuthService.register(req.body)
    
    res.status(201).json({
      success: true,
      data: result
    })
  } catch (error) {
    next(error)
  }
})

/**
 * @route POST /api/auth/login
 * @desc Login user
 * @access Public
 */
router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body
    const result = await AuthService.login(email, password)
    
    res.json({
      success: true,
      data: result
    })
  } catch (error) {
    error.statusCode = 401
    next(error)
  }
})

/**
 * @route GET /api/auth/profile
 * @desc Get current user profile
 * @access Private
 */
router.get('/profile', authenticate, async (req, res, next) => {
  try {
    const profile = await AuthService.getUserProfile(req.user.id)
    
    res.json({
      success: true,
      data: profile
    })
  } catch (error) {
    next(error)
  }
})

/**
 * @route PUT /api/auth/profile
 * @desc Update user profile
 * @access Private
 */
router.put('/profile', authenticate, validate(updateProfileSchema), async (req, res, next) => {
  try {
    const updatedProfile = await AuthService.updateProfile(req.user.id, req.body)
    
    res.json({
      success: true,
      data: updatedProfile
    })
  } catch (error) {
    next(error)
  }
})

/**
 * @route POST /api/auth/verify-token
 * @desc Verify JWT token
 * @access Private
 */
router.post('/verify-token', authenticate, (req, res) => {
  res.json({
    success: true,
    data: {
      valid: true,
      user: req.user
    }
  })
})

/**
 * @route GET /api/auth/roles
 * @desc Get available user roles
 * @access Public
 */
router.get('/roles', (req, res) => {
  res.json({
    success: true,
    data: Object.values(USER_ROLES)
  })
})

module.exports = router
