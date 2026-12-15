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
  Taupe: '#9e8d7e',
  White: '#fff',
  Yellow: '#e8ca68',
};
