const httpService = require('./httpService')
const { USER_ROLES } = require('./authService')

class UserService {
    /**
     * Create a new user
     * @param {Object} userData - User data
     * @param {string} requestingUserId - ID of the user making the request
     * @param {string} requestingUserRole - Role of the user making the request
     * @returns {Promise<Object>} Created user
     */
    async createUser(userData, requestingUserId = null, requestingUserRole = null) {
        try {
            console.log(`[UserService] Creating user with email: ${userData.email}`)

            // Validate required fields
            this.validateUserData(userData)

            // Role-based authorization for user creation
            if (requestingUserRole && !this.canCreateUser(requestingUserRole, userData.role)) {
                throw new Error('Insufficient permissions to create user with this role')
            }

            // Create user in backend
            const createdUser = await httpService.createUser(userData)

            // Transform for frontend (remove sensitive data)
            const transformedUser = this.transformUserForFrontend(createdUser)

            console.log(`[UserService] User created successfully with ID: ${createdUser.id}`)

            return {
                ...transformedUser,
                message: 'User created successfully'
            }
        } catch (error) {
            console.error('[UserService] Error creating user:', error.message)
            throw error
        }
    }

    /**
     * Get user by ID
     * @param {string} userId - User ID
     * @param {string} requestingUserId - ID of the user making the request
     * @param {string} requestingUserRole - Role of the user making the request
     * @returns {Promise<Object>} User details
     */
    async getUserById(userId, requestingUserId = null, requestingUserRole = null) {
        try {
            console.log(`[UserService] Getting user ${userId}`)

            // Authorization check - users can only view their own profile unless admin
            if (requestingUserId && requestingUserRole) {
                if (!this.canAccessUser(userId, requestingUserId, requestingUserRole)) {
                    throw new Error('Unauthorized access to user profile')
                }
            }

            const user = await httpService.getUserById(userId)

            if (!user) {
                throw new Error('User not found')
            }

            return this.transformUserForFrontend(user, requestingUserRole)
        } catch (error) {
            console.error('[UserService] Error getting user:', error.message)
            throw error
        }
    }

    /**
     * Get user by email
     * @param {string} email - User email
     * @param {string} requestingUserRole - Role of the user making the request
     * @returns {Promise<Object>} User details
     */
    async getUserByEmail(email, requestingUserRole = null) {
        try {
            console.log(`[UserService] Getting user by email: ${email}`)

            const user = await httpService.getUserByEmail(email)

            if (!user) {
                throw new Error('User not found')
            }

            return this.transformUserForFrontend(user, requestingUserRole)
        } catch (error) {
            console.error('[UserService] Error getting user by email:', error.message)
            throw error
        }
    }

    /**
     * Update user
     * @param {string} userId - User ID
     * @param {Object} updateData - Data to update
     * @param {string} requestingUserId - ID of the user making the request
     * @param {string} requestingUserRole - Role of the user making the request
     * @returns {Promise<Object>} Updated user
     */
    async updateUser(userId, updateData, requestingUserId = null, requestingUserRole = null) {
        try {
            console.log(`[UserService] Updating user ${userId}`)

            // Authorization check
            if (requestingUserId && requestingUserRole) {
                if (!this.canModifyUser(userId, requestingUserId, requestingUserRole)) {
                    throw new Error('Unauthorized to modify this user')
                }
            }

            // Validate update data
            this.validateUserUpdateData(updateData)

            // Role change authorization
            if (updateData.role && !this.canChangeRole(requestingUserRole, updateData.role)) {
                throw new Error('Insufficient permissions to change user role')
            }

            const updatedUser = await httpService.updateUser(userId, updateData)

            console.log(`[UserService] User updated successfully: ${userId}`)

            return this.transformUserForFrontend(updatedUser, requestingUserRole)
        } catch (error) {
            console.error('[UserService] Error updating user:', error.message)
            throw error
        }
    }

    /**
     * Delete user
     * @param {string} userId - User ID
     * @param {string} requestingUserId - ID of the user making the request
     * @param {string} requestingUserRole - Role of the user making the request
     * @returns {Promise<Object>} Success response
     */
    async deleteUser(userId, requestingUserId = null, requestingUserRole = null) {
        try {
            console.log(`[UserService] Deleting user ${userId}`)

            // Authorization check - only admins can delete users, and users can't delete themselves
            if (requestingUserRole !== USER_ROLES.ADMIN) {
                throw new Error('Only administrators can delete users')
            }

            if (requestingUserId === userId) {
                throw new Error('Cannot delete your own account')
            }

            await httpService.deleteUser(userId)

            console.log(`[UserService] User deleted successfully: ${userId}`)

            return {
                success: true,
                message: 'User deleted successfully'
            }
        } catch (error) {
            console.error('[UserService] Error deleting user:', error.message)
            throw error
        }
    }

    /**
     * Get all users (admin only)
     * @param {Object} params - Query parameters
     * @param {string} requestingUserRole - Role of the user making the request
     * @returns {Promise<Object>} List of users
     */
    async getAllUsers(params = {}, requestingUserRole = null) {
        try {
            console.log(`[UserService] Getting all users`)

            // Only admins can view all users
            if (requestingUserRole !== USER_ROLES.ADMIN) {
                throw new Error('Only administrators can view all users')
            }

            const response = await httpService.getAllUsers(params)

            // Handle different response formats
            let users = []
            let totalCount = 0

            if (response.content) {
                // Paginated response
                users = response.content
                totalCount = response.totalElements
            } else if (Array.isArray(response)) {
                // Simple array response
                users = response
                totalCount = response.length
            } else if (response.users) {
                // Custom response format
                users = response.users
                totalCount = response.totalCount || users.length
            }

            // Transform users for frontend
            const transformedUsers = users.map(user => this.transformUserForFrontend(user, requestingUserRole))

            return {
                users: transformedUsers,
                totalCount,
                page: params.page || 0,
                size: params.size || 10
            }
        } catch (error) {
            console.error('[UserService] Error getting all users:', error.message)
            throw error
        }
    }

    /**
     * Validate user data for creation
     * @param {Object} userData - User data to validate
     */
    validateUserData(userData) {
        const requiredFields = ['username', 'email']

        for (const field of requiredFields) {
            if (!userData[field] || userData[field].trim() === '') {
                throw new Error(`${field} is required`)
            }
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(userData.email)) {
            throw new Error('Email must be valid')
        }
    }

    /**
     * Validate user update data
     * @param {Object} updateData - Data to validate
     */
    validateUserUpdateData(updateData) {
        // Email validation if provided
        if (updateData.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            if (!emailRegex.test(updateData.email)) {
                throw new Error('Email must be valid')
            }
        }

        // Username validation if provided
        if (updateData.username && updateData.username.trim() === '') {
            throw new Error('Username cannot be empty')
        }
    }

    /**
     * Check if user can create another user with specific role
     * @param {string} requestingUserRole - Role of requesting user
     * @param {string} targetRole - Role to assign to new user
     * @returns {boolean}
     */
    canCreateUser(requestingUserRole, targetRole) {
        if (requestingUserRole === USER_ROLES.ADMIN) {
            return true // Admin can create any user
        }

        // Allow users to create CUSTOMER accounts (self-registration)
        if (!targetRole || targetRole === USER_ROLES.CUSTOMER) {
            return true
        }

        // Regular users cannot create other users with elevated roles
        return false
    }

    /**
     * Check if user can access another user's profile
     * @param {string} targetUserId - ID of user to access
     * @param {string} requestingUserId - ID of requesting user
     * @param {string} requestingUserRole - Role of requesting user
     * @returns {boolean}
     */
    canAccessUser(targetUserId, requestingUserId, requestingUserRole) {
        // Admin can access any user
        if (requestingUserRole === USER_ROLES.ADMIN) {
            return true
        }

        // Users can only access their own profile
        return targetUserId === requestingUserId
    }

    /**
     * Check if user can modify another user
     * @param {string} targetUserId - ID of user to modify
     * @param {string} requestingUserId - ID of requesting user
     * @param {string} requestingUserRole - Role of requesting user
     * @returns {boolean}
     */
    canModifyUser(targetUserId, requestingUserId, requestingUserRole) {
        // Admin can modify any user
        if (requestingUserRole === USER_ROLES.ADMIN) {
            return true
        }

        // Users can only modify their own profile
        return targetUserId === requestingUserId
    }

    /**
     * Check if user can change role
     * @param {string} requestingUserRole - Role of requesting user
     * @param {string} newRole - New role to assign
     * @returns {boolean}
     */
    canChangeRole(requestingUserRole, newRole) {
        // Only admins can change roles
        return requestingUserRole === USER_ROLES.ADMIN
    }

    /**
     * Transform user data for frontend consumption
     * @param {Object} user - Raw user from backend
     * @param {string} requestingUserRole - Role of requesting user
     * @returns {Object} Transformed user
     */
    transformUserForFrontend(user, requestingUserRole = null) {
        const transformedUser = {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            street: user.street,
            city: user.city,
            state: user.state,
            zipCode: user.zipCode,
            country: user.country,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        }

        return transformedUser
    }
}

module.exports = new UserService()