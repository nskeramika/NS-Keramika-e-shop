import { addItem, cartCount, formatPrice } from './cart-store';

function updateBadges(): void {
  const count = cartCount();
  document.querySelectorAll<HTMLElement>('[data-cart-count]').forEach((el) => {
    el.textContent = String(count);
  });
}

let toastTimer: number | undefined;

export function showToast(message: string): void {
  let toast = document.querySelector<HTMLElement>('[data-toast]');
  if (!toast) {
    toast = document.createElement('div');
    toast.setAttribute('data-toast', '');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast?.classList.remove('is-visible'), 3200);
}

window.addEventListener('cart:change', updateBadges);
updateBadges();

document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const addButton = target.closest<HTMLButtonElement>('[data-add-to-cart]');
  if (addButton) {
    if (addButton.disabled) return;
    const data = addButton.dataset;
    const slug = data.slug;
    const title = data.title;
    const price = Number(data.price);
    const variant = data.variant?.trim() || undefined;
    const image = data.image ?? '';
    const alt = data.alt ?? title ?? '';
    const max = Number(data.max ?? '0');
    if (!slug || !title || !Number.isFinite(price)) return;

    const qtyInput = document.querySelector<HTMLInputElement>('[data-qty-input]');
    const qty = Math.max(1, Math.floor(Number(qtyInput?.value ?? '1') || 1));

    const finalQty = addItem({ slug, variant, title, price, image, alt, max }, qty, showToast);
    const label = variant ? `${title} – ${variant}` : title;
    showToast(`Přidáno do košíku: ${label} (${finalQty} ks)`);
    addButton.classList.add('is-added');
    window.setTimeout(() => addButton.classList.remove('is-added'), 900);
    return;
  }

  const qtyButton = target.closest<HTMLButtonElement>('[data-qty-step]');
  if (qtyButton) {
    const input = document.querySelector<HTMLInputElement>('[data-qty-input]');
    if (!input) return;
    const step = Number(qtyButton.dataset.qtyStep ?? '1');
    const current = Math.max(1, Math.floor(Number(input.value) || 1));
    const max = Number(input.max || '0');
    const next = Math.max(1, current + step);
    input.value = String(max > 0 ? Math.min(next, max) : next);
    return;
  }
});

document.addEventListener('change', (event) => {
  const input = event.target;
  if (input instanceof HTMLInputElement && input.matches('[data-qty-input]')) {
    const max = Number(input.max || '0');
    const value = Math.max(1, Math.floor(Number(input.value) || 1));
    input.value = String(max > 0 ? Math.min(value, max) : value);
  }
});

// jen pro případ, že se cena formátuje ještě někdy v šabloně
void formatPrice;
