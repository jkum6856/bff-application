const { AuthService, USER_ROLES} = require('../services/authService')

// Authenticate JWT token
const authenticate = async (req, res, next) => {
    console.log('Authenticating request.......................................')
    try {
        const authHeader = req.headers.authorization

        if (!authHeader || !authHeader.startsWith('bearer ')) {
            return res.status(401).json({
                success: false,
                error: {
                    message: 'Access token required'
                }
            })
            
        }

        // See foor optimizations
        const token = authHeader.substring(7) // Remove 'bearer ' part

        const { user, decoded } = await AuthService.verifyToken(token)

        req.user = decoded  // Use decoded JWT payload which has userId
        req.userRole = decoded.role
        console.log('Authenticated user:', decoded.userId, 'Role:', decoded.role)

        next()

    } catch (error) {
        return res.status(401).json ({
            success: false,
            error: {
                message: 'Invalid or expired token'
            }
        })
        
    }
}

// Check if the user has required role

const hasRole = (roles) => {
    const allowedRoles = Array.isArray(roles) ? roles : [roles]

    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
            error: {
                message: 'Authentication required'
            }
            })
            
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: {
                    message: 'Insufficient permission'
                }
            })
            
        }

        next()
    }

}

// const optionalAuth = async (req, res, next) => { // Investigate more
//   try {
//     const authHeader = req.headers.authorization
    
//     if (authHeader && authHeader.startsWith('bearer ')) {
//       const token = authHeader.substring(7)
//       const { user, decoded } = await AuthService.verifyToken(token)
//       req.user = decoded  // Use decoded JWT payload which has userId
//       console.log('Optional auth........................ - authenticated user:', decoded.userId, 'Role:', decoded.role)
//       req.userRole = decoded.role
//       req.userId = decoded.userId
//     }
    
//     next()
//   } catch (error) {
//     // Continue without authentication
//     next()
//   }
// }

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    
    if (authHeader && authHeader.startsWith('bearer ')) {
      const token = authHeader.substring(7)
      const { user, decoded } = await AuthService.verifyToken(token)
      req.user = decoded
      req.userRole = decoded.role
      req.userId = decoded.userId
      console.log('Optional auth - authenticated user:', decoded.userId, 'Role:', decoded.role)
    } else {
      // Set defaults for unauthenticated requests
      req.user = null
      req.userRole = null
      req.userId = null
    }
    
    next()
  } catch (error) {
    // Set defaults when authentication fails
    req.user = null
    req.userRole = null
    req.userId = null
    next()
  }
}

// Customers only access middleware
const isCustomer = hasRole(USER_ROLES.CUSTOMER)

// Supplier only access middleware
const isSupplier = hasRole(USER_ROLES.SUPPLIER)

// Steward only access middleware
const isSteward = hasRole(USER_ROLES.STEWARD)

// Both suppliers and stewards
const isSupplierOrSteward = hasRole([USER_ROLES.SUPPLIER, USER_ROLES.STEWARD])

module.exports = {
  authenticate,
  hasRole,
  isCustomer,
  isSupplier,
  isSteward,
  isSupplierOrSteward,
  optionalAuth
}