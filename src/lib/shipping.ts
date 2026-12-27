import { getEntry } from 'astro:content';
import { SHIPPING } from '../data/site';

export type ShippingId = 'pickup' | 'address';

export interface ShippingOption {
  id: ShippingId;
  label: string;
  note: string;
  price: number;
}

const fallback = (id: ShippingId) => SHIPPING.find((option) => option.id === id)!;

/**
 * Ceny a texty dopravy se berou z Pages CMS (stránka „Doprava a balné“).
 * Když v souboru něco chybí, použijí se výchozí hodnoty ze `site.ts`.
 */
export async function getShippingOptions(): Promise<ShippingOption[]> {
  const entry = await getEntry('pages', 'doprava');
  const data = entry?.data;

  const pickupFallback = fallback('pickup');
  const addressFallback = fallback('address');

  return [
    {
      id: 'pickup',
      label: data?.pickupLabel ?? pickupFallback.label,
      note: data?.pickupNote ?? pickupFallback.note,
      price: data?.pickupPrice ?? pickupFallback.price,
    },
    {
      id: 'address',
      label: data?.addressLabel ?? addressFallback.label,
      note: data?.addressNote ?? addressFallback.note,
      price: data?.addressPrice ?? addressFallback.price,
    },
  ];
}
