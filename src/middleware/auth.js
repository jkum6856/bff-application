const { AuthService, USER_ROLES} = require('../services/authService')

// Authenticate JWT token
const authenticate = async (req, res, next) => {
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

        const { user } = await AuthService.verifyToken(token)

        req.user = user
        req.userRole = user.role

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

const requireRole = (roles) => {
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

const optionalAuth = async (req, res, next) => { // Investigate more
  try {
    const authHeader = req.headers.authorization
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7)
      const { user } = await AuthService.verifyToken(token)
      req.user = user
      req.userRole = user.role
    }
    
    next()
  } catch (error) {
    // Continue without authentication
    next()
  }
}

// Customers only access middleware
const requireCustomer = requireRole(USER_ROLES.CUSTOMER)

// Supplier only access middleware
const requireSupplier = requireRole(USER_ROLES.SUPPLIER)

// Steward only access middleware
const requireSteward = requireRole(USER_ROLES.STEWARD)

// Both suppliers and stewards
const requireSupplierOrSteward = requireRole([USER_ROLES.SUPPLIER, USER_ROLES.STEWARD])

module.exports = {
  authenticate,
  requireRole,
  requireCustomer,
  requireSupplier,
  requireSteward,
  requireSupplierOrSteward,
  optionalAuth
}