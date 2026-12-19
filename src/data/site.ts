export const site = {
  name: 'NS keramika',
  owner: 'Daniela Doskočilová',
  tagline: 'Ručně točená keramika z dílny ve Svojetice.',
  description:
    'Užitková i dekorativní keramika točená výhradně na hrnčířském kruhu. Každý kus je originál. E-shop NS keramika.',
  email: 'info@nskeramika.cz',
  phone: '+420 724 352 910',
  phoneHref: 'tel:+420724352910',
  address: {
    street: 'Svojetice, Habrová, č.e. 285',
    zip: '251 62',
    city: 'Svojetice',
    full: 'Svojetice, Habrová, č.e. 285, 251 62 Svojetice',
  },
  facebook: 'https://www.facebook.com/NS-keramika-593239604481073',
  // Doplň před spuštěním (povinné údaje e-shopu)
  ico: '',
  dic: '',
} as const;

export const SHIPPING = [
  {
    id: 'pickup',
    label: 'Zásilkovna – výdejní místo',
    note: 'Vyberete si nejbližší výdejní místo nebo Z-BOX.',
    price: 79,
  },
  {
    id: 'address',
    label: 'Doručení na adresu',
    note: 'Zásilkovna doručí balík přímo na vaši adresu.',
    price: 99,
  },
] as const;

export type ShippingId = (typeof SHIPPING)[number]['id'];

export const CATEGORIES = [
  { value: 'misy', label: 'Mísy a servírování' },
  { value: 'hrnky', label: 'Hrnky a džbány' },
  { value: 'dekorace', label: 'Dekorace a svícny' },
  { value: 'ostatni', label: 'Ostatní' },
] as const;

export const STATUS_LABELS: Record<string, string> = {
  in_stock: 'Skladem',
  made_to_order: 'Na objednávku',
  sold_out: 'Vyprodáno',
};
