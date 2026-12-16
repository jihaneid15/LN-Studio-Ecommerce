export const bucket = 'product-images';
const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export function statusOf(p) {
  return p.archived_at ? 'archived' : p.is_active ? 'published' : 'draft';
}

export function matches(p, query, category) {
  return (!category || category === p.category_id) &&
    [p.name_en, p.name_ar, p.id].some(s => s.toLowerCase().includes(query.trim().toLowerCase()));
}

export function editProduct(p, categories) {
  const variants = (p?.product_variants ?? []).filter(v => v.is_active)
    .sort((a,b) => a.color_order - b.color_order || a.size_order - b.size_order);
  const images = (p?.product_images ?? []).filter(i => i.is_active)
    .sort((a,b) => (a.color || '').localeCompare(b.color || '') || a.display_order - b.display_order);
  return {
    id: p?.id ?? crypto.randomUUID(), updated_at: p?.updated_at ?? null,
    category_id: p?.category_id ?? categories[0]?.id ?? '',
    status: p ? statusOf(p) : 'draft',
    name_en: p?.name_en ?? '', name_ar: p?.name_ar ?? '',
    description_en: p?.description_en ?? '', description_ar: p?.description_ar ?? '',
    price: p?.price ?? '', old_price: p?.old_price ?? '',
    original_variants: variants.map(({id,updated_at}) => ({id,updated_at})),
    original_images: images.map(({id,updated_at}) => ({id,updated_at})),
    variants, images,
  };
}

export function newImage(file, color) {
  if (!extensions[file.type] || !file.size || file.size > 5 * 1024 * 1024) {
    throw new Error('Use JPG, PNG or WebP images up to 5 MB each.');
  }
  const id = crypto.randomUUID();
  return { id, file, color, image_path: 'storage/' + id + '.' + extensions[file.type] };
}

export function payload(form, categories) {
  const price = Number(form.price);
  const old_price = form.old_price === '' ? null : Number(form.old_price);
  if (!form.name_en.trim() || !form.name_ar.trim() || !form.category_id) throw new Error('Enter both names and a category.');
  if (form.price === '' || !Number.isFinite(price) || price < 0 ||
      (old_price !== null && (!Number.isFinite(old_price) || old_price < price))) {
    throw new Error('Check the price. The original price cannot be lower than the selling price.');
  }
  const colors = [], sizes = [], keys = new Set();
  function index(list, value) {
    if (!list.includes(value)) list.push(value);
    return list.indexOf(value);
  }
  const variants = form.variants.map(v => {
    const size = v.size.trim(), color = v.color.trim(), stock_quantity = Number(v.stock_quantity);
    if (!size || !color || v.stock_quantity === '' || !Number.isInteger(stock_quantity) ||
        stock_quantity < 0 || stock_quantity > 2147483647) throw new Error('Check each size, color and stock quantity.');
    const key = JSON.stringify([size,color]).toLowerCase();
    if (keys.has(key)) throw new Error('Each size and color combination must be unique.');
    keys.add(key);
    return { size, color, stock_quantity, size_order: index(sizes,size), color_order: index(colors,color) };
  });
  const counts = new Map();
  const images = form.images.map(({color,image_path}) => {
    if (color && !colors.includes(color)) throw new Error('Reassign images from removed colors.');
    const display_order = counts.get(color) ?? 0;
    counts.set(color,display_order + 1);
    return { color, image_path, display_order };
  });
  if (form.status === 'published') {
    if (!categories.some(c => c.id === form.category_id && c.is_active)) throw new Error('Select an active category.');
    if (!colors.length || colors.some(c => !counts.has(null) && !counts.has(c))) {
      throw new Error('Publishing requires a variant and a shared or matching image for every color.');
    }
  }
  return { ...form, name_en: form.name_en.trim(), name_ar: form.name_ar.trim(),
    description_en: form.description_en.trim() || null, description_ar: form.description_ar.trim() || null,
    price, old_price, variants, images };
}

// A retry may reuse only uploads acknowledged for this file and object path.
const completedUploads = new WeakMap();

export async function saveProduct(client, form, categories) {
  const item = payload(form, categories);
  for (const image of form.images) {
    if (!image.file) continue;
    const path = image.image_path.slice(8);
    if (completedUploads.get(image.file) === path) continue;
    const { error } = await client.storage.from(bucket).upload(path, image.file, { upsert: false });
    if (Number(error?.statusCode) === 409) {
      throw new Error('Image name conflict. Remove the image and select it again.');
    }
    if (error) {
      throw new Error('Image upload failed. Check your connection and bucket permissions.');
    }
    completedUploads.set(image.file, path);
  }
  const { error } = await client.rpc('save_studio_product', { item });
  if (error?.code === '40001') throw new Error('Product or inventory changed. Cancel and reload before editing again.');
  if (error) throw new Error('Could not confirm the save. Reload products before retrying.');
  if (typeof BroadcastChannel !== 'undefined') {
    const updates = new BroadcastChannel('ln-catalog');
    updates.postMessage('changed');
    updates.close();
  }
}
