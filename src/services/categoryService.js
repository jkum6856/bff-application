const httpService = require('./httpService')
const { USER_ROLES } = require('./authService')

class CategoryService {
  /**
   * Get all categories with role-based filtering
   */
  async getCategories(filters = {}, userRole = null) {
    try {
      console.log('🔄 CategoryService: Getting categories with filters:', filters, 'userRole:', userRole)
      const categories = await httpService.getCategories(filters)
      
      if (!categories || !Array.isArray(categories)) {
        console.log('⚠️ CategoryService: No categories found or not array format')
        return []
      }

      console.log('📦 CategoryService: Raw categories count:', categories.length)
      console.log('🔄 CategoryService: Sample raw category:', JSON.stringify(categories[0], null, 2))

      // Apply role-based filtering
      const filtered = this.applyRoleBasedFiltering(categories, userRole)
      console.log('✅ CategoryService: Filtered categories count:', filtered.length)
      console.log('🔄 CategoryService: Sample filtered category:', JSON.stringify(filtered[0], null, 2))
      
      return filtered
    } catch (error) {
      console.error('❌ CategoryService: Error fetching categories:', error.message)
      throw error
    }
  }

  /**
   * Get a single category by ID
   */
  async getCategoryById(id, userRole = null) {
    try {
      const category = await httpService.getCategoryById(id)
      
      if (!category) {
        return null
      }

      // Apply role-based filtering
      const filteredCategories = this.applyRoleBasedFiltering([category], userRole)
      return filteredCategories.length > 0 ? filteredCategories[0] : null
    } catch (error) {
      console.error(`Error fetching category ${id}:`, error.message)
      throw error
    }
  }

  /**
   * Apply role-based filtering
   */
  applyRoleBasedFiltering(categories, userRole) {
    switch (userRole) {
      case USER_ROLES.CUSTOMER:
        return this.filterForCustomer(categories)
      
      case USER_ROLES.SUPPLIER:
        return this.filterForSupplier(categories)
      
      case USER_ROLES.STEWARD:
        return this.filterForSteward(categories)
      
      default:
        // No authentication - return customer view
        return this.filterForCustomer(categories)
    }
  }

  /**
   * Filter categories for CUSTOMER role
   * - Only active categories
   * - Basic information only
   * - Transform to frontend expected format
   */
  filterForCustomer(categories) {
    return categories
      .filter(category => category.status === 'active' || !category.status) // Handle missing status
      .map(category => ({
        id: category.id.toString(), // Ensure string ID for frontend
        name: category.name,
        description: category.description,
        imageUrl: category.imageUrl
      }))
  }

  /**
   * Filter categories for SUPPLIER role
   * - All categories they can use
   * - Additional supplier-relevant information
   */
  filterForSupplier(categories) {
    return categories
      .filter(category => category.status === 'active' || !category.status) // Handle missing status
      .map(category => ({
        id: category.id.toString(),
        name: category.name,
        description: category.description,
        imageUrl: category.imageUrl,
        status: category.status,
        createdAt: category.createdAt
      }))
  }

  /**
   * Filter categories for STEWARD role
   * - All categories regardless of status
   * - Full category details including admin fields
   */
  filterForSteward(categories) {
    return categories.map(category => ({
      ...category,
      id: category.id.toString() // Ensure string ID consistency
    }))
  }
}

module.exports = new CategoryService()
