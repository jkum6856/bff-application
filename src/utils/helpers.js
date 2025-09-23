/**
 * Common utility functions
 */

/**
 * Validate if a value is a positive integer
 * @param {any} value - Value to validate
 * @returns {boolean} - True if valid positive integer
 */
const isPositiveInteger = (value) => {
  const num = parseInt(value)
  return !isNaN(num) && num > 0 && Number.isInteger(num)
}

/**
 * Safe JSON parse with fallback
 * @param {string} jsonString - JSON string to parse
 * @param {any} fallback - Fallback value if parsing fails
 * @returns {any} - Parsed object or fallback
 */
const safeJsonParse = (jsonString, fallback = null) => {
  try {
    return JSON.parse(jsonString)
  } catch (error) {
    return fallback
  }
}

/**
 * Create standardized API response
 * @param {boolean} success - Success status
 * @param {any} data - Response data
 * @param {string} message - Optional message
 * @returns {Object} - Standardized response object
 */
const createApiResponse = (success, data = null, message = null) => {
  const response = { success }
  
  if (data !== null) {
    response.data = data
  }
  
  if (message) {
    response.message = message
  }
  
  return response
}

/**
 * Create standardized error response
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 * @returns {Object} - Standardized error response
 */
const createErrorResponse = (message, statusCode = 500) => {
  return {
    success: false,
    error: {
      message,
      statusCode
    }
  }
}

module.exports = {
  isPositiveInteger,
  safeJsonParse,
  createApiResponse,
  createErrorResponse
}
