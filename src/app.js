const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const rateLimit = require('express-rate-limit')

const config = require('./config')
const { errorHandler, notFound } = require('./middleware/errorHandler')

// Import routes
const indexRoutes = require('./routes/index')
const productRoutes = require('./routes/products')
const categoryRoutes = require('./routes/categories')
const authRoutes = require('./routes/auth')
const cartRoutes = require('./routes/cart')
const orderRoutes = require('./routes/orders')
const userRoutes = require('./routes/users')

const app = express()

// Security middleware
app.use(helmet())

// CORS configuration
app.use(cors(config.cors))

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: {
    success: false,
    error: {
      message: 'Too many requests from this IP, please try again later.'
    }
  }
})
app.use(limiter)

// Logging middleware
if (config.app.env === 'development') {
  app.use(morgan('dev'))
} else {
  app.use(morgan('combined'))
}

// Body parsing middleware
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`)
  next()
})

// Routes
app.use('/api', indexRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/users', userRoutes)

// 404 handler
app.use(notFound)

// Error handling middleware (must be last)
app.use(errorHandler)

const PORT = config.app.port

const server = app.listen(PORT, () => {
  console.log(`Shop BFF server is running on port ${PORT}`)
  console.log(`Environment: ${config.app.env}`)
  console.log(`Product Service URL: ${config.microservices.productService.url}`)
})

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully')
  server.close(() => {
    console.log('Process terminated')
  })
})

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully')
  server.close(() => {
    console.log('Process terminated')
  })
})

module.exports = app
