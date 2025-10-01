const Joi = require('joi')

// Define validation schemas
const schemas = {
    productQuery: Joi.object({
        categoryId: Joi.number().integer().min(1),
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
    }).unknown(true),

    // Add category path parameter validation
    categoryParams: Joi.object({
        categoryId: Joi.string().pattern(/^\d+$/).required() // ✅ String that contains only digits
    }),
    
    // Cart validation schemas
    addItemToCart: Joi.object({
        productId: Joi.string().required(),
        quantity: Joi.number().integer().min(1).required()
    }),
    
    updateCartItem: Joi.object({
        quantity: Joi.number().integer().min(1).required()
    }),
    
    
    cartItemParams: Joi.object({
        productId: Joi.string().required()
    })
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
const validate = (schema, target = 'body') => {
    return (req, res, next) => {
        let dataToValidate;
        let errorMessage;
        
        switch (target) {
            case 'params':
                dataToValidate = req.params;
                errorMessage = 'Invalid path parameters';
                break;
            case 'query':
                dataToValidate = req.query;
                errorMessage = 'Invalid query parameters';
                break;
            case 'body':
            default:
                dataToValidate = req.body;
                errorMessage = 'Invalid request data';
                break;
        }
        
        const { error } = schema.validate(dataToValidate)
        if (error) {
            return res.status(400).json({
                status: 'error',
                message: errorMessage,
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
