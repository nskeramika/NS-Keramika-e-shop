# NS keramika — e-shop

Jednoduchý, rychlý a vkusný e-shop pro ruční keramiku. Statický frontend v **Astro + Tailwind CSS**, správa produktů přes **Pages CMS** (formulář v prohlížeči, bez kódování), košík s **Stripe Checkout** a dopravou **Zásilkovna**, hosting **Cloudflare Pages** zdarma.

## Co je uvnitř

- **Frontend:** Astro 5 + Tailwind CSS 4, vlastní teplý design (krémová, hlína, olivová)
- **Produkty:** Markdown soubory v `src/content/products/`, spravované přes Pages CMS
- **Texty a fotky na webu:** úvodní stránka, O mně a Kurzy jsou v `src/content/pages/` a dají se upravovat ve stejném formuláři v Pages CMS
- **Galerie:** samostatná stránka `/galerie` s fotkami, které nemusí být v e-shopu (stejný CMS, knihovna `Fotky do galerie`)
- **Akce a novinky:** stránka `/akce-a-novinky` se seznamem novinek a akcí (CMS položka **Prodejní akce a novinky**, pole `posts`); vypíná se přepínačem `visible` a zmizí z menu i webu
- **Varianty produktů:** nepovinné pole `variants` (název, cena, počet kusů) — jeden produkt může mít více velikostí/barev, zákazník si vybere variantu a cena i sklad se řídí jí; bez variant funguje původní chování. U „Na objednávku“ lze zadat vlastní dobu dodání (`leadTime`)
- **Skrytí Kurzů:** v CMS přepínač „Zobrazit stránku Kurzy na webu“ (v `kurzy.md` pole `visible`) — bez mazání obsahu
- **Fotky:** nahrané přímo z mobilu do `src/assets/products/`, při buildu se automaticky zmenší a převedou na WebP
- **Košík:** v prohlížeči (localStorage), bez registrace zákazníka
- **Platby:** Stripe Checkout (karta, Apple Pay/Google Pay)
- **Doprava:** Zásilkovna – výdejní místo (widget) nebo doručení na adresu
- **Sklad:** počet kusů je informativní; po objednávce se stav upraví ručně v Pages CMS (návod pro mamku to popisuje)
- **Objednávkový e-mail:** volitelně přes Resend (zdarma do 100 e-mailů/den) + Stripe webhook
- **Hosting:** Cloudflare Pages (zdarma), build z GitHubu

## Rychlé spuštění lokálně

```bash
npm install
cp .env.example .env
npm run dev
```

Web běží na `http://localhost:4321`.

Pro zkoušku bez Stripe klíče stačí košík; tlačítko „Pokračovat k platbě“ vrátí chybu, dokud v `.env` nebude `STRIPE_SECRET_KEY`.

### Užitečné příkazy

```bash
npm run dev      # vývojový server
npm run build    # produkční build do dist/
npm run check    # typová kontrola
npm test         # unit testy (varianty, sklad, košík, validace objednávky)
```

## Struktura projektu

```
.pages.yml                  konfigurace Pages CMS (produkty + fotky)
astro.config.mjs            Astro + Cloudflare adapter + Tailwind
wrangler.toml               Cloudflare Pages nastavení (nodejs_compat)
src/
  components/               Header, Footer, ProductCard
  content/products/         jednotlivé produkty (Markdown)
  content/pages/            texty a fotky úvodní stránky, O mně a Kurzů
  assets/gallery/           fotky do galerie (CMS knihovna Fotky do galerie)
  data/site.ts              kontakty, ceny dopravy, kategorie
  layouts/BaseLayout.astro  hlavní šablona, SEO, fonty
  lib/                      pomocné funkce (ceny, stav skladu, env)
  lib/order-items.ts        validace položek košíku (ceny, varianty, sklad)
  pages/                    všechny stránky + API endpointy
    api/checkout.ts         vytvoří Stripe Checkout Session
    api/stripe-webhook.ts   ověří podpis a pošle e-mail s objednávkou
  scripts/                  košík (localStorage) a logika košíku
  content/pages/akce-a-novinky.md  akce a novinky (CMS)
  styles/global.css         Tailwind theme + komponenty
  assets/products/          fotky produktů (CMS sem nahrává)
  assets/site/              hero a fotka do sekce O mně
public/                     favicon, robots.txt, návod pro mamku
```

## Co doplnit před spuštěním

1. **Údaje pro obchodní podmínky** — v `src/data/site.ts` doplň `ico` (a případně `dic`). Bez IČO nejsou podmínky kompletní.
2. **Ceny dopravy a balného** — upravují se v Pages CMS na stránce **Doprava a balné** (výchozí hodnoty jsou v `src/data/site.ts`: výdejní místo 100 Kč, adresa 140 Kč).
- **Kategorie e-shopu (sekce)** — spravují se v Pages CMS v kolekci **Kategorie e-shopu (sekce)** (`src/content/kategorie/*.md`); produkt se na ně odkazuje výběrem kategorie.
3. **Fotky** — ukázkové fotky jsou dočasně z původního webu. Nahraď je vlastními (přes Pages CMS nebo ručně).
4. **Ukázkové produkty** — klidně je smaž nebo uprav v Pages CMS.

## 1) GitHub

1. Přihlas se na [github.com](https://github.com) a vytvoř nový repozitář, např. `ns-keramika` (může být privátní, je to zdarma).
2. V projektu inicializuj Git a nahraj kód:

```bash
cd ns-keramika
git init -b main
git add .
git commit -m "NS keramika – e-shop"
git remote add origin https://github.com/<tvuj-username>/ns-keramika.git
git push -u origin main
```

> Pokud repozitář zakládáš přes web GitHubu, nepřidávej README ani .gitignore — jinak bude při prvním pushi konflikt. Když už tam jsou, použij `git pull --rebase origin main` a vyřeš případný konflikt.

## 2) Cloudflare Pages (hosting zdarma)

1. Přihlas se na [dash.cloudflare.com](https://dash.cloudflare.com).
2. Vlevo **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Povol přístup k GitHubu a vyber repozitář `ns-keramika`.
4. Nastav:
   - **Project name:** `ns-keramika`
   - **Production branch:** `main`
   - **Framework preset:** `Astro` (nebo None)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. V **Environment variables** přidej:

| Proměnná | Hodnota | Poznámka |
|---|---|---|
| `NODE_VERSION` | `22` | build na Node 22 |
| `STRIPE_SECRET_KEY` | `sk_test_...` | zatím testovací klíč, později live |
| `PUBLIC_PACKETA_API_KEY` | tvůj klíč Zásilkovny | veřejný, bez něj funguje ruční zadání místa |
| `PUBLIC_SITE_URL` | `https://www.nskeramika.cz` | až po přetažení domény; pro testy nech prázdné nebo `https://ns-keramika.pages.dev` |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` | volitelné, až po vytvoření webhooku |
| `RESEND_API_KEY` | `re_...` | volitelné, pro e-mail s objednávkou |
| `ORDER_EMAIL` | tvůj e-mail | volitelné |
| `ORDER_FROM` | `NS keramika <onboarding@resend.dev>` | volitelné |

6. Klikni **Save and Deploy**. První build běží cca 1–2 minuty.
7. Po dokončení otevři adresu `https://ns-keramika.pages.dev`.

> `wrangler.toml` už obsahuje `compatibility_flags = ["nodejs_compat"]`, takže Cloudflare ví, jak worker spustit.

## 3) Stripe (platby)

Nejdřív vše v **Test mode** (v Stripe Dashboard přepínač vpravo nahoře).

1. Přihlas se na [dashboard.stripe.com](https://dashboard.stripe.com) → **Developers** → **API keys**.
2. Zkopíruj **Secret key** (`sk_test_...`) a vlož ho do Cloudflare jako `STRIPE_SECRET_KEY` (Secret) a lokálně do `.env`.
3. Testovací karta: `4242 4242 4242 4242`, libovolné budoucí datum, libovolné CVC, PSČ např. `11000`.
4. **Webhook (doporučeno, kvůli e-mailům s objednávkou):**
   - Developers → **Webhooks** → **Add endpoint**
   - URL: `https://<tvoje-domena>/api/stripe-webhook` (testovací `https://ns-keramika.pages.dev/api/stripe-webhook` je také v pořádku)
   - Events: `checkout.session.completed` a `checkout.session.async_payment_succeeded`
   - Zkopíruj **Signing secret** (`whsec_...`) do Cloudflare jako `STRIPE_WEBHOOK_SECRET`.
5. Až budeš připraven prodávat: aktivuj Stripe účet (údaje firmy/osoby, bankovní účet), přepni do **Live mode**, vygeneruj live secret key a nahraď `STRIPE_SECRET_KEY` v Cloudflare. Webhook pro live mode vytvoř znovu a nahraď i `STRIPE_WEBHOOK_SECRET`.

> Stripe nemá měsíční paušál, platí se jen poplatek z provedené platby.

## 4) Zásilkovna — výběr výdejního místa

1. Přihlas se do klientského portálu Zásilkovny ([client.packeta.com](https://client.packeta.com)) a získej **API klíč** pro widget.
2. Vlož ho do Cloudflare jako `PUBLIC_PACKETA_API_KEY` (veřejná proměnná, nevadí že je vidět v kódu) a do `.env`.
3. Po přebuildování se v košíku u dopravy objeví tlačítko **„Vybrat výdejní místo“**, které otevře oficiální widget Zásilkovny.
4. Bez klíče funguje záložní režim — zákazník výdejní místo vypíše ručně. Pro ostrý provoz widget doporučuji.

## 5) Pages CMS (správa produktů)

1. Přihlas se na [app.pagescms.org](https://app.pagescms.org) svým **GitHub** účtem.
2. Nainstaluj GitHub App na účet, kde je repozitář, a otevři projekt `ns-keramika`.
3. Pages CMS načte `.pages.yml`; vlevo se objeví **Keramika (produkty)**, **Kategorie e-shopu (sekce)**, **Úvodní stránka**, **O mně**, **Kurzy**, **Galerie**, **Prodejní akce a novinky**, **Doprava a balné** a knihovny fotek (**Fotky produktů**, **Fotky na web**, **Fotky do galerie**).
4. Otevři existující produkt nebo některou ze stránek, zkontroluj pole, případně přidej nový výrobek.
5. **Pozvat mamku:** v projektu otevři **Collaborators** → **Invite collaborator** → zadej její e-mail. Mamka dostane pozvánku e-mailem, přihlásí se stejnou adresou a **nepotřebuje GitHub účet** — jen formulář.

Podrobný návod pro ni je v [`NAVOD-PRO-MAMKU.md`](./NAVOD-PRO-MAMKU.md) a v krátké printable verzi na `/navod-pro-mamku.html` (jakmile web poběží).

## 6) Volitelný e-mail s objednávkou (Resend)

Když Stripe potvrdí platbu, webhook pošle na `ORDER_EMAIL` přehledný e-mail s položkami, dopravou, výdejním místem a kontaktem.

1. Zaregistruj se na [resend.com](https://resend.com) (free plán).
2. Vytvoř API key a vlož do Cloudflare jako `RESEND_API_KEY`.
3. `ORDER_EMAIL` nastav na e-mail, na který chceš objednávky dostávat.
4. `ORDER_FROM` může zůstat `NS keramika <onboarding@resend.dev>` — v tom případě musí být `ORDER_EMAIL` stejný e-mail, jaký máš u Resendu. Později můžeš ověřit doménu a posílat z `objednavky@nskeramika.cz`.

Bez Resendu objednávky uvidíš ve Stripe Dashboardu v sekci **Payments** (včetně metadat s položkami a výdejním místem).

## 7) Testovací scénář

1. **Nahraj první hrnek:** v Pages CMS → Keramika (produkty) → New entry. Vyplň název, cenu, popis, stav `Skladem`, počet kusů, nahraj fotku z mobilu a ulož. Po ~1–2 minutách obnov web.
2. **Zkontroluj web:** produkt se objeví v `/eshop` i na `/`. Zkus ho přidat do košíku.
3. **Zkušební objednávka:** v košíku vyber dopravu, u Zásilkovny vyber/vyplň výdejní místo, vyplň jméno a telefon a klikni na platbu.
4. Na Stripe Checkout zaplať testovací kartou `4242 4242 4242 4242`.
5. Po přesměrování na „Děkujeme“ zkontroluj: košík je prázdný, ve Stripe Dashboardu je platba v testovém režimu a (pokud máš webhook + Resend) dorazil e-mail s objednávkou.
6. Ve Stripe Dashboardu zkus platbu refundovat, až budeš chtít.

## 8) Přetažení domény `nskeramika.cz`

Až bude nový web připravený:

1. V Cloudflare Pages → projekt → **Custom domains** → Add domain → `www.nskeramika.cz` (a případně `nskeramika.cz`).
2. Cloudflare ti ukáže potřebné DNS záznamy (CNAME na `ns-keramika.pages.dev`).
3. U současného správce domény uprav DNS podle instrukcí Cloudflare (nejjednodušší je přesunout DNS do Cloudflare a nastavit nameservery).
4. Po ověření domény nastav `PUBLIC_SITE_URL=https://www.nskeramika.cz` a aktualizuj Stripe webhook URL.
5. Starý web ponech běžet ještě pár dní, dokud se DNS neprojeví.

## Řešení problémů

- **Obrázky se v `npm run dev` nezobrazují** → ověř, že běží `NODE_ENV=development` (skript `npm run dev` to už řeší přes `cross-env`).
- **Platba vrací chybu „Platbu teď nelze připravit“** → chybí `STRIPE_SECRET_KEY` v Cloudflare/`.env`.
- **`Invalid binding SESSION` při buildu** → je to upozornění Cloudflare adapteru; projekt sessions nepoužívá, ignoruj.
- **Zásilkovna widget se neukáže** → chybí `PUBLIC_PACKETA_API_KEY` nebo blokuje skript; použij ruční zadání výdejního místa.
- **Build na Cloudflare selže na Node verzi** → nastav `NODE_VERSION=22`.

## Bezpečnost

- Tajné klíče patří jen do Cloudflare Environment variables (Secret) a lokálního `.env` (ignorováno Gitem).
- Do repozitáře nikdy necommituj `.env` ani `.dev.vars`.
- Veřejný `PUBLIC_PACKETA_API_KEY` je určený pro widget a není tajný.
- Po přechodu na live Stripe vyměň klíče a zkontroluj, že webhook směřuje na produkční doménu.
