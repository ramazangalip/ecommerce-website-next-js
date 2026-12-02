import { Product } from '@/types/ecommerce';

export const SITE_NAME = 'VisionDevStudio';
export const SITE_TITLE = 'VisionDevStudio | Yeni Nesil E-Ticaret Deneyimi';
export const SITE_DESCRIPTION =
  'VisionDevStudio — Mekansal derinlik, 3D etkileşimli vitrin ve Stripe güvenli ödeme altyapısıyla modern e-ticaret deneyimi.';

export function getBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

function toAbsoluteUrl(pathOrUrl: string, baseUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${baseUrl}${normalizedPath}`;
}

export function buildHomeJsonLd(products: Product[]) {
  const baseUrl = getBaseUrl();

  const organization = {
    '@type': 'Organization',
    '@id': `${baseUrl}/#organization`,
    name: SITE_NAME,
    url: baseUrl,
    logo: {
      '@type': 'ImageObject',
      url: `${baseUrl}/logo1.png`,
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'destek@visiondevstudio.com',
      contactType: 'customer service',
      availableLanguage: ['Turkish'],
    },
  };

  const website = {
    '@type': 'WebSite',
    '@id': `${baseUrl}/#website`,
    url: baseUrl,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    inLanguage: 'tr-TR',
    publisher: {
      '@id': `${baseUrl}/#organization`,
    },
  };

  const itemList = {
    '@type': 'ItemList',
    '@id': `${baseUrl}/#product-catalog`,
    name: 'VisionDevStudio Ürün Kataloğu',
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Product',
        name: product.title,
        description: product.description,
        image: toAbsoluteUrl(product.image_url, baseUrl),
        category: product.category_name || undefined,
        sku: product.slug,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'TRY',
          price: (product.price_cents / 100).toFixed(2),
          availability:
            product.stock_quantity > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
          url: `${baseUrl}/#urunler`,
          seller: {
            '@id': `${baseUrl}/#organization`,
          },
        },
      },
    })),
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [organization, website, itemList],
  };
}
