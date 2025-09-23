const Joi = require('joi')

// Define validation schemas
const schemas = {
    productQuery: Joi.object({
        category: Joi.string(),
        search: Joi.string(),
        minPrice: Joi.number().min(0),
        maxPrice: Joi.number().min(0),
        sortBy: Joi.string().valid('price', 'name', 'created'),
        sortOrder: Joi.string().valid('asc', 'desc'),
        page: Joi.number().integer().min(1),
        limit: Joi.number().integer().min(1).max(100)
    }).unknown(true),
    
    categoryQuery: Joi.object({
        search: Joi.string(),
        sortBy: Joi.string().valid('name', 'created'),
        sortOrder: Joi.string().valid('asc', 'desc')
    }).unknown(true),
    
    categoryProductsQuery: Joi.object({
        limit: Joi.number().integer().min(1).max(100).default(5)
    }).unknown(true),
    
    categoryProductSearchQuery: Joi.object({
        q: Joi.string().min(1).required(),
        limit: Joi.number().integer().min(1).max(100)
    }).unknown(true),
    
    productSearchQuery: Joi.object({
        q: Joi.string().min(1).required(),
        limit: Joi.number().integer().min(1).max(100),
        sortBy: Joi.string().valid('price', 'name', 'created'),
        sortOrder: Joi.string().valid('asc', 'desc')
    }).unknown(true)
}

// Validation middleware factory for query parameters
const validateQuery = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.query)
        if (error) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid query parameters',
                details: error.details.map(x => x.message)
            })
        }
        next()
    }
}

// Validation middleware factory for request body
const validate = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.body)
        if (error) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid request data',
                details: error.details.map(x => x.message)
            })
        }
        next()
    }
}

module.exports = {
    validateQuery,
    validate,
    schemas
}
