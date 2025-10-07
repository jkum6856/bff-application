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
    }),
    
    // Product management schemas
    createProduct: Joi.object({
        name: Joi.string().min(1).max(255).required(),
        description: Joi.string().max(1000).required(),
        price: Joi.number().min(0).required(),
        categoryId: Joi.number().integer().min(1).required(), 
        stockQuantity: Joi.number().integer().min(0).required(), // Backend named as stockCount
        imageUrl: Joi.string().uri().optional(),
        status: Joi.string().valid('APPROVED', 'PENDING', 'REJECTED').default('PENDING'),
        brandName: Joi.string().max(100).optional(),
        supplierId: Joi.string().required()
    }),
    
    updateProduct: Joi.object({
        name: Joi.string().min(1).max(255).optional(),
        description: Joi.string().max(1000).optional(),
        price: Joi.number().min(0).optional(),
        categoryId: Joi.number().integer().min(1).optional(),
        stockQuantity: Joi.number().integer().min(0).optional(),
        imageUrl: Joi.string().uri().optional(),
        brandName: Joi.string().max(100).optional(),
        status: Joi.string().valid('APPROVED', 'PENDING', 'REJECTED').optional(),
        comment: Joi.string().max(500).optional()
    }),
    
    productParams: Joi.object({
        id: Joi.string().required()
    }),

    approvalparam: Joi.object({
        status: Joi.string().valid('APPROVED', 'REJECTED').required(),
        comment: Joi.string().max(500).optional()
    }),

    // Order validation schemas
    createOrder: Joi.object({
        shippingAddress: Joi.object({
            street: Joi.string().min(1).max(255).optional(),
            city: Joi.string().min(1).max(100).optional(),
            state: Joi.string().min(1).max(100).optional(),
            zipCode: Joi.string().min(1).max(20).optional(),
            country: Joi.string().min(1).max(100).optional()
        }).optional(),
        notes: Joi.string().max(500).optional()
    }),
    
    orderParams: Joi.object({
        orderId: Joi.string().required()
    }),
    
    orderQuery: Joi.object({
        page: Joi.number().integer().min(0),
        size: Joi.number().integer().min(1).max(100),
        sortBy: Joi.string().valid('createdAt', 'total', 'status'),
        sortOrder: Joi.string().valid('asc', 'desc')
    }).unknown(true),

    // User validation schemas
    createUser: Joi.object({
        username: Joi.string().min(1).max(100).required(),
        email: Joi.string().email().required(),
        role: Joi.string().valid('ADMIN', 'CUSTOMER', 'SUPPLIER').optional(),
        street: Joi.string().max(255).optional(),
        city: Joi.string().max(100).optional(),
        state: Joi.string().max(100).optional(),
        zipCode: Joi.string().max(20).optional(),
        country: Joi.string().max(100).optional()
    }),
    
    updateUser: Joi.object({
        username: Joi.string().min(1).max(100).optional(),
        email: Joi.string().email().optional(),
        role: Joi.string().valid('ADMIN', 'CUSTOMER', 'SUPPLIER').optional(),
        street: Joi.string().max(255).optional(),
        city: Joi.string().max(100).optional(),
        state: Joi.string().max(100).optional(),
        zipCode: Joi.string().max(20).optional(),
        country: Joi.string().max(100).optional()
    }),
    
    userParams: Joi.object({
        userId: Joi.string().required()
    }),
    
    userEmailParams: Joi.object({
        email: Joi.string().email().required()
    }),
    
    userQuery: Joi.object({
        page: Joi.number().integer().min(0),
        size: Joi.number().integer().min(1).max(100),
        sortBy: Joi.string().valid('username', 'email', 'createdAt', 'role'),
        sortOrder: Joi.string().valid('asc', 'desc'),
        role: Joi.string().valid('ADMIN', 'CUSTOMER', 'SUPPLIER').optional()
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
