const errorHandler = (err, req, res, next) => {
    console.error('Error occurred', err)

    // Default error
    let error = {
        statusCode: errorHandler.statusCode || 500,
        message: err.message || 'Internal server error'
    }

    // Axios errors from microservice calls
    if(err.response) {
        error.statusCode = err.response.status
        error.message = err.response.data?.message || err.response.statusText || 'Microservice error'
    }

    // Network/timeout errors
  if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
    error.statusCode = 503
    error.message = 'Service Unavailable - Unable to connect to microservice'
  }

  if (err.code === 'ECONNABORTED') {
    error.statusCode = 504
    error.message = 'Gateway Timeout - Microservice request timed out'
  }

  // Validation errors
  if (err.name === 'ValidationError') {
    error.statusCode = 400
    error.message = err.message
  }

  // Hide error details in production
  if (process.env.NODE_ENV === 'production' && error.statusCode === 500) {
    error.message = 'Internal Server Error'
  }

  res.status(error.statusCode).json({
    success: false,
    error: {
      message: error.message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  })

}

const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Route ${req.originalUrl} not found`
    }
  })
}

module.exports = {
  errorHandler,
  notFound
}