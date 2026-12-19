import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      price: z.number().int().nonnegative(),
      description: z.string().min(1),
      category: z.enum(['misy', 'hrnky', 'dekorace', 'ostatni']).default('ostatni'),
      status: z.enum(['in_stock', 'made_to_order', 'sold_out']).default('in_stock'),
      stock: z.number().int().min(0).default(0),
      image: image(),
      imageAlt: z.string().optional(),
      featured: z.boolean().default(false),
      order: z.number().default(100),
      published: z.boolean().default(true),
    }),
});

export const collections = { products };
