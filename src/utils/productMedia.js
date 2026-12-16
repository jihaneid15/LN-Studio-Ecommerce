export function productColors(product) {
  return product.colors?.length ? product.colors : ['Default'];
}

export function productImages(product, color) {
  const variantImages = product.colorImages?.[color];
  const paths = variantImages?.length ? variantImages : [product.image, ...(product.images || [])];
  return [...new Set(paths.filter(Boolean))];
}

export const swatchColors = {
  'Baby Blue': '#a9c7dd',
  Beige: '#c9b59c',
  Black: '#26251f',
  Blue: '#4a6896',
  Brown: '#8a6148',
  Burgundy: '#692e3c',
  Champagne: '#deccb0',
  Chocolate: '#5a3d32',
  Cream: '#f1e7d3',
  'Dark Denim': '#334453',
  Ivory: '#f5efdf',
  Navy: '#202d4d',
  Olive: '#747246',
  Taupe: '#9e8d7e',
  White: '#fff',
  Yellow: '#e8ca68',
};

export function supportingViews(views, current, limit = 2) {
  const seen = new Set([current.path]);
  const result = [];
  const same = views.filter(view => view.color === current.color);
  const others = views.filter(view => view.color !== current.color);
  const fronts = others.filter(view => view.index === 0);
  for (const view of [...same, ...fronts, ...others]) {
    if (seen.has(view.path)) continue;
    seen.add(view.path);
    result.push(view);
    if (result.length === limit) break;
  }
  return result;
}
