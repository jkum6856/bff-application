// Ensure authorization

const authorizationService = require("../services/authorizationService")

const requirePermission = (resource, action, checkOwnership = false) => {
    return authorizationService.requirePermission(resource, action, checkOwnership)
}

const requireOwnership = (resource) => {
    return async (req, res, next) => {
        try {
            const { user } = req // Extracted from the token by authenticate middleware

            if (!user) {
                return res.status(401).json({
                    success: false,
                    error: { message: 'Authentication required' }
                })
            }

            
            const resourceOwnerId = authorizationService.extractResourceOwnerId(req, resource)

            // For ownership checks between url parameter id and id in the token
            if (resourceOwnerId && resourceOwnerId !== user.id) {
                return res.status(403).json({
                    success: false,
                    error: { message: 'Access denied: You can only access your own resources' }
                })
            }

            next()
        } catch (error) {
            next(error)
        }
    }
}

const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'STEWARD') {
        return res.status(403).json({
            success: false,
            error: { message: 'Admin access required' }
        })
    }
    next()
}

const requireCustomer = (req, res, next) => {
    if (!req.user || req.user.role !== 'CUSTOMER') {
        return res.status(403).json({
            success: false,
            error: { message: 'Customer access required' }
        })
    }
    next()
}

const requireSupplier = (req, res, next) => {
  if (!req.user || req.user.role !== 'SUPPLIER') {
    return res.status(403).json({
      success: false,
      error: { message: 'Supplier access required' }
    })
  }
  next()
}

const requireSupplierOrAdmin = (req, res, next) => {
    if (!req.user || !['SUPPLIER', 'STEWARD'].includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            error: { message: 'Supplier or admin access required' }
        })
    }
    next()
}

const validateResourceOwnership = (resourceType) => {
    return async (req, res, next) => {
        try {
            const { user } = req

            if (!user) {
                return res.status(401).json({
                    success: false,
                    error: { message: 'Authentication required' }
                })
            }

            // Add resource context to request
            req.resourceContext = {
                type: resourceType,
                userId: user.id,
                userRole: user.role
            }

            next()
        } catch (error) {
            next(error)
        }
    }
}

module.exports = {
  requirePermission,
  requireOwnership,
  requireAdmin,
  requireCustomer,
  requireSupplier,
  requireSupplierOrAdmin,
  validateResourceOwnership,
  authorizationService
}
