import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

export const phoneSchema = z
  .string()
  .trim()
  .min(9, "Enter a valid phone number")
  .max(20, "Enter a valid phone number")
  .regex(/^[+0-9\s()-]+$/, "Enter a valid phone number");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Include at least one uppercase letter")
  .regex(/[a-z]/, "Include at least one lowercase letter")
  .regex(/[0-9]/, "Include at least one number");

export const registerSchema = z.object({
  firstName: z.string().trim().min(2, "Enter your first name").max(60),
  lastName: z.string().trim().min(2, "Enter your last name").max(60),
  email: emailSchema,
  phone: phoneSchema.optional().or(z.literal("")),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const addressSchema = z.object({
  recipient_name: z.string().trim().min(2, "Who should we deliver to?"),
  phone: phoneSchema,
  line1: z.string().trim().min(4, "Enter your street address"),
  line2: z.string().trim().optional().nullable(),
  area: z.string().trim().optional().nullable(),
  city: z.string().trim().min(2, "Select your city"),
  region: z.string().trim().min(2, "Select your region"),
  landmark: z.string().trim().optional().nullable(),
});

export const checkoutSchema = z.object({
  items: z
    .array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) }))
    .min(1, "Your cart is empty"),
  customer: z.object({
    name: z.string().trim().min(2, "Enter your full name"),
    email: emailSchema,
    phone: phoneSchema,
  }),
  address: addressSchema,
  deliveryMethod: z.enum(["standard", "express", "pickup"]).default("standard"),
  paymentChannel: z.enum(["mtn-momo", "telecel-cash", "at-money", "card", "cash-on-delivery"]),
  couponCode: z.string().trim().max(40).optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
  createAccount: z.boolean().optional(),
  password: z.string().optional(),
});

export const reviewSchema = z.object({
  productId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(90).optional(),
  body: z.string().trim().min(10, "Tell us a little more (at least 10 characters)").max(1200),
  authorName: z.string().trim().min(2, "Enter your name").max(60),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(160),
  sku: z.string().trim().min(2, "SKU is required").max(60),
  slug: z.string().trim().min(2).max(180).optional(),
  brand: z.string().trim().max(60).optional().nullable(),
  categoryId: z.coerce.number().int().positive("Choose a category"),
  price: z.coerce.number().min(0.01, "Price must be greater than 0"),
  comparePrice: z.coerce.number().min(0).optional().nullable(),
  costPrice: z.coerce.number().min(0).optional().nullable(),
  stock: z.coerce.number().int().min(0),
  shortDescription: z.string().trim().max(300).optional().nullable(),
  description: z.string().trim().max(6000).optional().nullable(),
  highlights: z.string().optional().nullable(),
  images: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).default("ACTIVE"),
  isFeatured: z.coerce.boolean().optional(),
  isFlashSale: z.coerce.boolean().optional(),
  freeShipping: z.coerce.boolean().optional(),
  warranty: z.string().trim().max(120).optional().nullable(),
  seller: z.string().trim().max(80).optional().nullable(),
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
});

export const couponSchema = z.object({
  code: z.string().trim().min(3, "Code is too short").max(30).toUpperCase(),
  description: z.string().trim().max(200).optional().nullable(),
  type: z.enum(["PERCENT", "FIXED", "FREE_SHIPPING"]),
  value: z.coerce.number().min(0),
  minSubtotal: z.coerce.number().min(0).default(0),
  maxDiscount: z.coerce.number().min(0).optional().nullable(),
  usageLimit: z.coerce.number().int().min(0).optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  isActive: z.coerce.boolean().optional(),
});
