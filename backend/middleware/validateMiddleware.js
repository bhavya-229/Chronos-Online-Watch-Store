const { z } = require('zod');

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return res.status(400).json({
      message: errors[0]?.message || 'Invalid request payload',
      errors,
    });
  }
  req.body = result.data;
  next();
};

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  phone: z.string().trim().optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
});

const resetPasswordSchema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const returnRequestSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  requestType: z.enum(['Return', 'Exchange', 'Warranty Service']),
  reason: z.string().trim().min(10, 'Please provide a brief explanation (at least 10 characters)').max(1000),
});

const stockAlertSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  email: z.string().trim().email('Valid email address is required'),
});

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  returnRequestSchema,
  stockAlertSchema,
};
