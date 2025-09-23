// Handles role based permissions
// Resourse ownership validation
// Actions upone authorization?


const { USER_ROLES } = require('./authService')

// Define permissions for each role
const ROLE_PERMISSION = {
    [USER_ROLES.CUSTOMER]: {
        // Products
        'products:read': true,
        'products:write': false,
        'products:delete': false,

        // Categories
        'categories:read': true,
        'categories:write': false,

        // Cart (own only)
        'cart:read:own': true,
        'cart:write:own': true,
        'cart:delete:own': true,
        'cart:read:any': false,

        // Users
        'users:read:own': true,
        'users:write:own': true,
        'users:read:any': false,
        'users:write:any': false

    },

    [USER_ROLES.SUPPLIER]: {
        // Products (own only)
        'products:read': true,
        'products:write:own': true,
        'products:delete:own': true,
        'products:write:any': false,

        // Categories
        'categories:read': true,
        'categories:write': false,

        // Cart (no access - suppliers don't have carts)
        'cart:read:own': false,
        'cart:write:own': false,
        'cart:delete:own': false,

        // Users
        'users:read:own': true,
        'users:write:own': true,
        'users:read:any': false
    },

    [USER_ROLES.STEWARD]: {
        // Full admin access
        'products:read': true,
        'products:write:any': true,
        'products:delete:any': true,

        'categories:read': true,
        'categories:write': true,
        'categories:delete': true,

        'cart:read:any': true,
        'cart:write:any': true,
        'cart:delete:any': true,

        'users:read:any': true,
        'users:write:any': true,
        'users:delete:any': true
    }
}

class AuthorizationService {

    hasPermission(userRole, permission) {
        const rolePermissions = ROLE_PERMISSIONS[userRole]
        if (!rolePermissions) {
            return false
        }
        return rolePermissions[permission] === true
    }

    canAccessOwnResource(userRole, resource, action) {
        return this.hasPermission(userRole, `${resource}:${action}:own`)
    }

    canAccessAnyResource(userRole, resource, action) {
        return this.hasPermission(userRole, `${resource}:${action}:any`)
    }

    authorize(userRole, userId, resource, action, resourceOwnerId = null) {
        // Check if user can access any resource (admin privileges)
        if (this.canAccessAnyResource(userRole, resource, action)) {
            return { authorized: true, reason: 'admin_access' }
        }

        // Check if user can access their own resource
        if (this.canAccessOwnResource(userRole, resource, action)) {
            // If no specific resource owner, allow (e.g., creating new resource)
            if (!resourceOwnerId) {
                return { authorized: true, reason: 'own_resource_creation' }
            }

            // Check ownership
            if (userId === resourceOwnerId) {
                return { authorized: true, reason: 'own_resource_access' }
            } else {
                return { authorized: false, reason: 'not_resource_owner' }
            }
        }

        // Check basic permission without ownership
        if (this.hasPermission(userRole, `${resource}:${action}`)) {
            return { authorized: true, reason: 'role_permission' }
        }

        return { authorized: false, reason: 'no_permission' }
    }

    // Protecting routes
    requirePermission(resource, action, checkOwnership = false) {
        return async (req, res, next) => {
            try {
                const { user } = req

                if (!user) {
                    return res.status(401).json({
                        success: false,
                        error: { message: 'Authentication required' }
                    })
                }

                let resourceOwnerId = null

                if (checkOwnership) {
                    // Extract resource owner ID from request
                    resourceOwnerId = this.extractResourceOwnerId(req, resource)
                }

                const authResult = this.authorize(
                    user.role,
                    user.id,
                    resource,
                    action,
                    resourceOwnerId
                )

                if (!authResult.authorized) {
                    return res.status(403).json({
                        success: false,
                        error: {
                            message: 'Insufficient permissions',
                            reason: authResult.reason
                        }
                    })
                }

                // Add authorization info to request
                req.authorization = authResult
                next()
            } catch (error) {
                next(error)
            }
        }
    }

    extractResourceOwnerId(req, resource) {
        switch (resource) {
            case 'cart':
                // For cart, the owner is always the authenticated user
                return req.user.id

            case 'orders':
                // Could be from req.params.userId or from database lookup
                return req.params.userId || req.user.id

            case 'products':
                // For products, need to check supplier ID
                return req.body.supplierId || req.params.supplierId

            default:
                return null
        }
    }

    filterDataByRole(data, userRole, userId, resourceType) {
        if (this.canAccessAnyResource(userRole, resourceType, 'read')) {
            // Admin can see everything
            return data
        }

        if (Array.isArray(data)) {
            return data.filter(item => this.canUserAccessResource(item, userRole, userId))
        } else {
            return this.canUserAccessResource(data, userRole, userId) ? data : null
        }
    }

    canUserAccessResource(resourceItem, userRole, userId) {
        // Define ownership fields for different resources
        const ownershipFields = {
            [USER_ROLES.CUSTOMER]: ['userId', 'customerId'],
            [USER_ROLES.SUPPLIER]: ['supplierId', 'sellerId'],
            [USER_ROLES.STEWARD]: [] // Stewards can access everything
        }

        const fieldsToCheck = ownershipFields[userRole] || []

        return fieldsToCheck.some(field => resourceItem[field] === userId)
    }
}

module.exports = new AuthorizationService()