import { isStockQuantity, variantKey } from '../utils/inventory.js';

// One embedded read keeps prices, options and media in the same database snapshot.
const selection = `
  name_en, name_ar, display_order,
  products (
    id, name_en, name_ar, description_en, description_ar, gender, tags,
    rating, price, old_price, legacy_stock_color, display_order,
    product_variants (size, color, size_order, color_order, stock_quantity),
    product_images (color, image_path, display_order)
  )
`;

const ordered = (rows, field) => [...rows].sort((a, b) => a[field] - b[field]);

function mapProduct(row, category) {
  const { product_variants: variants, product_images: images,
    old_price, legacy_stock_color, ...product } = row;
  const stock = {};
  for (const variant of variants) {
    if (!isStockQuantity(variant.stock_quantity)) throw new Error('Invalid catalog stock');
    stock[variantKey(row.id, variant.size, variant.color)] = variant.stock_quantity;
  }

  const gallery = ordered(images, 'display_order');
  const paths = color => gallery.filter(i => i.color === color).map(i => i.image_path);
  const shared = paths(null);
  const colors = [...new Set(ordered(variants, 'color_order').map(v => v.color))];
  const sizes = [...new Set(ordered(variants, 'size_order').map(v => v.size))];
  const colorImages = Object.fromEntries(colors.map(color => {
    const photos = paths(color);
    return [color, photos.length ? photos : shared];
  }));

  // Never substitute a different color's cover or synthesize a missing variant.
  if (!colors.length || colors.some(color => !colorImages[color].length)) return null;
  return {
    ...product, category, sizes, colors, colorImages, image: colorImages[colors[0]][0],
    oldPrice: old_price, legacyStockColor: legacy_stock_color, catalogStock: stock, liveStock: true,
  };
}

export async function readCatalog(client, signal) {
  const { data, error } = await client.from('categories').select(selection)
    .eq('is_active', true).eq('products.is_active', true)
    .eq('products.product_variants.is_active', true)
    .eq('products.product_images.is_active', true)
    .order('display_order').abortSignal(signal);
  if (error) throw new Error('Catalog request failed');

  const products = data.flatMap(category =>
    category.products.map(row => mapProduct(row, category.name_en)).filter(Boolean));
  return {
    products: ordered(products, 'display_order'),
    categories: data.map(category => category.name_en),
    categoryLabels: Object.fromEntries(data.filter(c => c.name_ar).map(c => [c.name_en, c.name_ar])),
  };
}
