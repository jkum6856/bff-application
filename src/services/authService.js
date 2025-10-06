const AWS = require('aws-sdk')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')
const { v4: uuidv4 } = require('uuid')
const config = require('../config')

const USER_ROLES = {
    CUSTOMER: 'CUSTOMER',
    SUPPLIER: 'SUPPLIER',
    STEWARD: 'STEWARD'
}

const USE_MOCK_AUTH = process.env.USE_MOCK_AUTH === 'true'

const MOCK_USERS = [
    {
        id: '1',
        email: 'jaliya.r.kumarasiri@gmail.com',
        password: '$2a$10$dummy.hash.for.password123', // password123
        role: USER_ROLES.CUSTOMER,
        firstName: 'Jaliya',
        lastName: 'Kumaraasiri',
        isActive: true
    
    },
    {
    id: '2',
    email: 'supplier@example.com',
    password: '$2a$10$dummy.hash.for.password123', // password123
    role: USER_ROLES.SUPPLIER,
    firstName: 'Jane',
    lastName: 'Supplier',
    companyName: 'Supplier Co.',
    isActive: true
  },
  {
    id: '3',
    email: 'steward@example.com',
    password: '$2a$10$dummy.hash.for.password123', // password123
    role: USER_ROLES.STEWARD,
    firstName: 'Admin',
    lastName: 'Steward',
    permissions: ['manage_products', 'manage_users', 'view_analytics'],
    isActive: true
  },
  {
    id: '4',
    email: 'supplier2@example.com',
    password: '$2a$10$dummy.hash.for.password123', // password123
    role: USER_ROLES.SUPPLIER,
    firstName: 'Jane2',
    lastName: 'Supplier',
    companyName: 'Supplier Co. 2',
    isActive: true
  },
]

  
  class AuthService {
    constructor() {
        this.jwtSecret = config.auth.jwtSecret
        console.log(`Auth service initialized in ${USE_MOCK_AUTH ? 'MOCK' : 'PRODUCTION'} mode`)

    }

    async login(email, password) {
        if (USE_MOCK_AUTH) {
            return this.mockLogin(email, password)
        } else {
            throw new Error('Real Cognito implementation is not yet implemented')
        }
    }

    async mockLogin(email, password) {
        const user = MOCK_USERS.find(u => u.email === email)

        if (!user) {
            throw new Error('Invalid credentials')
        }

        // For mock authentication, use simple password comparison
        // In production with real hashed passwords, use bcrypt.compare
        const isValidPassword = user.password === '$2a$10$dummy.hash.for.password123' 
            ? password === 'password123'  // All mock users use this password
            : password === user.password  // Direct comparison for non-hashed passwords
            
        if (!isValidPassword) {
            throw new Error("Invalid credentials");                                            
        }

        // To be used once cognito initialized
        if (!user.isActive) {
            throw new Error("User is not active");
        }

        const token = this.generateJWTToken(user)

        return {
            token, 
            user: this.sanitizeUser(user),
            expiresIn: '24h'
        }
    }

    async verifyToken(token) {
        const decoded = jwt.verify(token, this.jwtSecret)

        if (USE_MOCK_AUTH) {
            const user = MOCK_USERS.find(u => u.id === decoded.userId)

            if (!user) {
                throw new Error("Invalid token")
            }

            return {
                user: this.sanitizeUser(user), // Sanitize: remove password from the user(From mock users)
                decoded // The whole payload
            }
        } else {
            return {
                user: decoded,
                decoded
            }
        }

        
    }

    generateJWTToken(user) {
        const payload = {
            userId: user.id,
            email: user.email,
            role: user.role,
            firstName: user.firstName,
            lastName: user.lastName,
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // After 24h
        }

        return jwt.sign(payload, this.jwtSecret)
    }

    sanitizeUser(user) {
        const {password, ...sanitizedUser} = user
        return sanitizedUser
    }


  }

  module.exports = {
    AuthService: new AuthService(),
    USER_ROLES
  }