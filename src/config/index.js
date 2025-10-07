require('dotenv').config()

const config = {
    app: {
        port: process.env.PORT || 3000,
        env: process.env.NODE_ENV || 'development'
    }
    ,
    microservices: {
        productService: {
            url: process.env.PRODUCT_SERVICE_URL || 'http://localhost:8081',
            timeout: parseInt(process.env.REQUEST_TIMEOUT) || 5000
        },
        cartService: {
            url: process.env.CART_SERVICE_URL || 'http://localhost:8082',
            timeout: parseInt(process.env.REQUEST_TIMEOUT) || 5000
        },
        orderService: {
            url: process.env.ORDER_SERVICE_URL || 'http://localhost:8083',
            timeout: parseInt(process.env.REQUEST_TIMEOUT) || 5000
        },
        userService: {
            url: process.env.USER_SERVICE_URL || 'http://localhost:8084',
            timeout: parseInt(process.env.REQUEST_TIMEOUT) || 5000
        }
    },
    auth: {
    cognitoUserPoolId: process.env.COGNITO_USER_POOL_ID || 'us-east-1_dummy123',
    cognitoClientId: process.env.COGNITO_CLIENT_ID || 'dummy_client_id',
    cognitoRegion: process.env.COGNITO_REGION || 'us-east-1',
    jwtSecret: process.env.JWT_SECRET || 'dev_jwt_secret_key_change_in_production'
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100
  },

  cors: {
    origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','), // Default to localhost if not set
    credentials: true
  }

}

module.exports = config