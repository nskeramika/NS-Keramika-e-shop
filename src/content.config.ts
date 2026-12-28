import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(1),
        // Cena se u produktu s variantami bere z variant; bez variant je povinná.
        price: z.number().int().nonnegative().optional(),
        description: z.string().min(1),
        category: z.string().default('ostatni'),
        status: z.enum(['in_stock', 'made_to_order', 'sold_out']).default('in_stock'),
        stock: z.number().int().min(0).default(0),
        // Doba dodání u „Na objednávku“ – volný text, např. „cca 2 týdny“.
        leadTime: z.string().optional(),
        // Varianty (velikost, barva…): vlastní cena a počet kusů skladem.
        variants: z
          .array(
            z.object({
              label: z.string().min(1),
              price: z.number().int().nonnegative(),
              stock: z.number().int().min(0).default(0),
            }),
          )
          .optional(),
        image: image(),
        gallery: z.array(image()).optional(),
        imageAlt: z.string().optional(),
        featured: z.boolean().default(false),
        order: z.number().default(100),
        published: z.boolean().default(true),
      })
      .superRefine((data, ctx) => {
        if (!data.variants?.length && data.price === undefined) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['price'],
            message: 'Vyplňte cenu, nebo alespoň jednu variantu.',
          });
        }
      }),
});

const categories = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/kategorie' }),
  schema: z.object({
    title: z.string().min(1),
    order: z.number().default(100),
    visible: z.boolean().default(true),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      heading: z.string().optional(),

      // Domů
      heroEyebrow: z.string().optional(),
      heroTitleBefore: z.string().optional(),
      heroTitleAccent: z.string().optional(),
      heroLead: z.string().optional(),
      heroImage: image().optional(),
      heroImageAlt: z.string().optional(),
      heroNoteTitle: z.string().optional(),
      heroNoteText: z.string().optional(),
      productsTitle: z.string().optional(),
      productsText: z.string().optional(),
      aboutTitle: z.string().optional(),
      aboutText1: z.string().optional(),
      aboutText2: z.string().optional(),
      aboutQuote: z.string().optional(),
      aboutImage: image().optional(),
      aboutImageAlt: z.string().optional(),
      coursesTitle: z.string().optional(),
      coursesText: z.string().optional(),
      coursesButton: z.string().optional(),

      // O mně
      lead: z.string().optional(),
      image: image().optional(),
      imageAlt: z.string().optional(),
      bottomTitle: z.string().optional(),
      bottomText: z.string().optional(),
      bottomImage: image().optional(),
      bottomImageAlt: z.string().optional(),

      // Kurzy
      priceTitle: z.string().optional(),
      priceNote: z.string().optional(),
      maxTitle: z.string().optional(),
      maxNote: z.string().optional(),
      asideTitle: z.string().optional(),
      asideText: z.string().optional(),

      // Doprava a balné
      pickupLabel: z.string().optional(),
      pickupNote: z.string().optional(),
      pickupPrice: z.number().nonnegative().optional(),
      addressLabel: z.string().optional(),
      addressNote: z.string().optional(),
      addressPrice: z.number().nonnegative().optional(),

      // Galerie
      photos: z
        .array(
          z.object({
            image: image(),
            caption: z.string().optional(),
            alt: z.string().optional(),
          }),
        )
        .optional(),

      // Akce a novinky
      posts: z
        .array(
          z.object({
            title: z.string().min(1),
            date: z.string().optional(),
            text: z.string().optional(),
            image: image().optional(),
          }),
        )
        .optional(),

      // Skrytí stránky bez smazání (výchozí je zobrazená)
      visible: z.boolean().default(true),
    }),
});

export const collections = { products, categories, pages };
