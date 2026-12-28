import {
  CART_EVENT,
  formatPrice,
  itemKey,
  readCart,
  removeItem,
  updateQty,
  type CartItem,
} from './cart-store';

interface PickupPoint {
  id: string;
  name: string;
  address: string;
}

declare global {
  interface Window {
    Packeta?: {
      Widget?: {
        pick: (
          apiKey: string,
          callback: (point: Record<string, unknown> | null) => void,
          options?: Record<string, unknown>,
        ) => void;
      };
    };
  }
}

const PICKUP_KEY = 'ns-keramika-pickup-v1';

const emptyEl = document.querySelector<HTMLElement>('[data-cart-empty]');
const contentEl = document.querySelector<HTMLElement>('[data-cart-content]');
const itemsEl = document.querySelector<HTMLElement>('[data-cart-items]');
const subtotalEl = document.querySelector<HTMLElement>('[data-cart-subtotal]');
const shippingEl = document.querySelector<HTMLElement>('[data-cart-shipping]');
const totalEl = document.querySelector<HTMLElement>('[data-cart-total]');
const pickupSection = document.querySelector<HTMLElement>('[data-pickup-section]');
const addressSection = document.querySelector<HTMLElement>('[data-address-section]');
const pickupContact = document.querySelector<HTMLElement>('[data-pickup-contact]');
const pickupSummary = document.querySelector<HTMLElement>('[data-pickup-summary]');
const pickupSummaryContent = document.querySelector<HTMLElement>('[data-pickup-summary-content]');
const pickupEmpty = document.querySelector<HTMLElement>('[data-pickup-empty]');
const pickupChange = document.querySelector<HTMLButtonElement>('[data-pickup-change]');
const pickupManual = document.querySelector<HTMLElement>('[data-pickup-manual]');
const pickupManualInput = document.querySelector<HTMLInputElement>('[data-pickup-manual-input]');
const pickupManualNote = document.querySelector<HTMLElement>('[data-pickup-manual-note]');
const pickupWidgetBtn = document.querySelector<HTMLButtonElement>('[data-pickup-widget]');
const nameInput = document.querySelector<HTMLInputElement>('[data-customer-name]');
const phoneInput = document.querySelector<HTMLInputElement>('[data-customer-phone]');
const checkoutBtn = document.querySelector<HTMLButtonElement>('[data-checkout-button]');
const errorEl = document.querySelector<HTMLElement>('[data-cart-error]');

let packetaKey = '';

function getSelectedShipping(): { id: string; price: number; label: string } {
  const checked = document.querySelector<HTMLInputElement>('input[name="shipping"]:checked');
  if (!checked) return { id: 'pickup', price: 100, label: 'Zásilkovna – výdejní místo' };
  return {
    id: checked.value,
    price: Number(checked.dataset.shippingPrice ?? '0'),
    label: checked.dataset.shippingLabel ?? checked.value,
  };
}

function loadPickup(): PickupPoint | null {
  try {
    const raw = window.localStorage.getItem(PICKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PickupPoint>;
    if (!parsed || typeof parsed.name !== 'string' || !parsed.name) return null;
    return {
      id: typeof parsed.id === 'string' ? parsed.id : 'manual',
      name: parsed.name,
      address: typeof parsed.address === 'string' ? parsed.address : '',
    };
  } catch {
    return null;
  }
}

function savePickup(point: PickupPoint | null): void {
  try {
    if (point) window.localStorage.setItem(PICKUP_KEY, JSON.stringify(point));
    else window.localStorage.removeItem(PICKUP_KEY);
  } catch {
    /* ignore */
  }
}

let currentPickup: PickupPoint | null = loadPickup();

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderItems(cart: CartItem[]): void {
  if (!itemsEl) return;
  itemsEl.replaceChildren();
  const fragment = document.createDocumentFragment();

  for (const item of cart) {
    const row = el('div', 'flex gap-4 border-b border-line py-5 first:pt-0');
    const link = el('a', 'shrink-0');
    link.href = `/produkt/${item.slug}`;
    const img = el('img', 'h-24 w-24 rounded-xl object-cover bg-sand');
    img.src = item.image;
    img.alt = item.alt ?? item.title;
    img.loading = 'lazy';
    link.appendChild(img);
    row.appendChild(link);

    const info = el('div', 'flex min-w-0 flex-1 flex-col');
    const titleLink = el('a', 'font-display text-xl leading-tight hover:text-clay');
    titleLink.href = `/produkt/${item.slug}`;
    titleLink.textContent = item.title;
    info.appendChild(titleLink);

    if (item.variant) {
      info.appendChild(el('p', 'mt-0.5 text-sm text-muted', `Varianta: ${item.variant}`));
    }

    const priceLine = el(
      'p',
      'mt-1 text-sm text-muted',
      `${formatPrice(item.price)} / ks`,
    );
    info.appendChild(priceLine);

    const controls = el('div', 'mt-auto flex items-center justify-between gap-3 pt-3');
    const qtyWrap = el('div', 'inline-flex items-center rounded-full border border-line bg-surface');
    const minus = el('button', 'h-9 w-9 rounded-full text-lg leading-none hover:bg-sand', '−');
    minus.type = 'button';
    minus.setAttribute('aria-label', `Snížit počet ${item.title}`);
    minus.dataset.cartStep = '-1';
    minus.dataset.key = itemKey(item);
    qtyWrap.appendChild(minus);
    const qty = el('span', 'w-7 text-center text-sm font-medium', String(item.qty));
    qty.setAttribute('aria-live', 'polite');
    qtyWrap.appendChild(qty);
    const plus = el('button', 'h-9 w-9 rounded-full text-lg leading-none hover:bg-sand', '+');
    plus.type = 'button';
    plus.setAttribute('aria-label', `Zvýšit počet ${item.title}`);
    plus.dataset.cartStep = '1';
    plus.dataset.key = itemKey(item);
    qtyWrap.appendChild(plus);
    controls.appendChild(qtyWrap);

    if (item.max && item.max > 0 && item.qty >= item.max) {
      controls.appendChild(el('span', 'text-xs text-muted', `Max. ${item.max} ks`));
    }

    const right = el('div', 'flex items-center gap-4');
    const lineTotal = el('span', 'whitespace-nowrap font-semibold', formatPrice(item.price * item.qty));
    right.appendChild(lineTotal);
    const remove = el('button', 'text-xs text-muted underline underline-offset-4 hover:text-clay', 'Odebrat');
    remove.type = 'button';
    remove.dataset.cartRemove = itemKey(item);
    right.appendChild(remove);
    controls.appendChild(right);
    info.appendChild(controls);

    row.appendChild(info);
    fragment.appendChild(row);
  }

  itemsEl.appendChild(fragment);
}

function renderPickup(): void {
  if (!pickupSummary || !pickupSummaryContent || !pickupEmpty) return;
  if (currentPickup) {
    pickupSummary.hidden = false;
    pickupEmpty.hidden = true;
    pickupSummaryContent.replaceChildren();
    const name = el('strong', 'block font-display text-lg', currentPickup.name);
    const address = el('span', 'block text-sm text-muted', currentPickup.address || 'Výdejní místo');
    pickupSummaryContent.append(name, address);
  } else {
    pickupSummary.hidden = true;
    pickupEmpty.hidden = false;
  }
}

function renderSections(): void {
  const shipping = getSelectedShipping();
  const isPickup = shipping.id === 'pickup';
  if (pickupSection) pickupSection.hidden = !isPickup;
  if (addressSection) addressSection.hidden = isPickup;
  if (pickupContact) pickupContact.hidden = !isPickup;

  if (pickupExtended()) {
    if (pickupManual) pickupManual.hidden = true;
    if (pickupManualNote) pickupManualNote.hidden = true;
    if (pickupWidgetBtn) pickupWidgetBtn.hidden = false;
  } else {
    if (pickupManual) pickupManual.hidden = !isPickup;
    if (pickupManualNote) pickupManualNote.hidden = !isPickup;
    if (pickupWidgetBtn) pickupWidgetBtn.hidden = true;
  }
}

function pickupExtended(): boolean {
  return Boolean(packetaKey && window.Packeta?.Widget?.pick);
}

function renderTotals(cart: CartItem[]): void {
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shipping = getSelectedShipping();
  const shippingCost = cart.length ? shipping.price : 0;
  if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
  if (shippingEl) shippingEl.textContent = cart.length ? formatPrice(shippingCost) : '—';
  if (totalEl) totalEl.textContent = formatPrice(subtotal + shippingCost);
}

function render(): void {
  const cart = readCart();
  const hasItems = cart.length > 0;
  if (emptyEl) emptyEl.hidden = hasItems;
  if (contentEl) contentEl.hidden = !hasItems;
  if (checkoutBtn) checkoutBtn.disabled = !hasItems;
  renderItems(cart);
  renderTotals(cart);
  renderSections();
  renderPickup();
}

function openPacketaWidget(): void {
  if (!pickupExtended() || !packetaKey) return;
  window.Packeta?.Widget?.pick(
    packetaKey,
    (point) => {
      if (!point) return;
      const name = String(point.name ?? 'Výdejní místo');
      const street = String(point.street ?? '');
      const city = String(point.city ?? '');
      const zip = String(point.zip ?? '');
      const address = [street, [zip, city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
      currentPickup = { id: String(point.id ?? 'packeta'), name, address };
      savePickup(currentPickup);
      renderPickup();
      if (errorEl) errorEl.hidden = true;
    },
    { language: 'cs' },
  );
}

if (pickupWidgetBtn) {
  pickupWidgetBtn.addEventListener('click', openPacketaWidget);
}

if (pickupChange) {
  pickupChange.addEventListener('click', openPacketaWidget);
}

if (pickupManualInput) {
  pickupManualInput.value = currentPickup?.name ?? '';
  pickupManualInput.addEventListener('input', () => {
    const value = pickupManualInput.value.trim();
    if (!value) {
      currentPickup = null;
      savePickup(null);
    } else {
      currentPickup = { id: 'manual', name: value, address: '' };
      savePickup(currentPickup);
    }
    renderPickup();
  });
}

document.querySelectorAll<HTMLInputElement>('input[name="shipping"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    const cart = readCart();
    renderTotals(cart);
    renderSections();
    if (errorEl) errorEl.hidden = true;
  });
});

if (itemsEl) {
  itemsEl.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const stepBtn = target.closest<HTMLButtonElement>('[data-cart-step]');
    if (stepBtn) {
      const key = stepBtn.dataset.key;
      if (!key) return;
      const cart = readCart();
      const item = cart.find((i) => itemKey(i) === key);
      if (!item) return;
      updateQty(key, item.qty + Number(stepBtn.dataset.cartStep ?? '0'));
      return;
    }
    const removeBtn = target.closest<HTMLButtonElement>('[data-cart-remove]');
    if (removeBtn?.dataset.cartRemove) {
      removeItem(removeBtn.dataset.cartRemove);
    }
  });
}

window.addEventListener(CART_EVENT, render);
window.addEventListener('storage', (event) => {
  if (event.key === 'ns-keramika-cart-v1') render();
});
window.addEventListener('load', renderSections);

async function loadRuntimeConfig(): Promise<void> {
  try {
    const response = await fetch('/api/config', { cache: 'no-store' });
    if (!response.ok) return;
    const data = (await response.json()) as { packetaApiKey?: unknown };
    if (typeof data.packetaApiKey === 'string') {
      packetaKey = data.packetaApiKey.trim();
      renderSections();
    }
  } catch {
    /* statický náhled bez API – zůstane ruční zadání */
  }
}

void loadRuntimeConfig();

if (checkoutBtn) {
  checkoutBtn.addEventListener('click', async () => {
    if (errorEl) errorEl.hidden = true;
    const cart = readCart();
    if (!cart.length) return;

    const shipping = getSelectedShipping();
    const isPickup = shipping.id === 'pickup';

    if (isPickup) {
      if (!currentPickup) {
        showError('Vyberte prosím výdejní místo Zásilkovny.');
        return;
      }
      const customerName = nameInput?.value.trim() ?? '';
      const customerPhone = phoneInput?.value.trim() ?? '';
      if (customerName.length < 2) {
        showError('Vyplňte jméno a příjmení, ať víme, komu zásilku adresovat.');
        nameInput?.focus();
        return;
      }
      if (customerPhone.length < 6) {
        showError('Vyplňte prosím telefonní číslo.');
        phoneInput?.focus();
        return;
      }
      if (pickupManualInput && !pickupExtended() && currentPickup.id === 'manual') {
        currentPickup.name = pickupManualInput.value.trim() || currentPickup.name;
        if (!currentPickup.name) {
          showError('Napište prosím název výdejního místa.');
          return;
        }
      }
    }

    const originalText = checkoutBtn.textContent;
    checkoutBtn.disabled = true;
    checkoutBtn.textContent = 'Přesouvám na platební bránu…';

    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          items: cart.map(({ slug, variant, qty }) => ({ slug, variant, qty })),
          shipping: shipping.id,
          pickupPoint: isPickup ? currentPickup : undefined,
          customer: isPickup
            ? {
                name: nameInput?.value.trim(),
                phone: phoneInput?.value.trim(),
              }
            : undefined,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!response.ok || !data.url) {
        throw new Error(data.error || 'Platbu se nepodařilo připravit.');
      }
      window.location.assign(data.url);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Platbu se nepodařilo připravit.';
      showError(message);
      checkoutBtn.disabled = false;
      checkoutBtn.textContent = originalText;
    }
  });
}

function showError(message: string): void {
  if (!errorEl) return;
  errorEl.textContent = message;
  errorEl.hidden = false;
  errorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

render();
