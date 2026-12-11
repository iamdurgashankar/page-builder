export const IMAGE_ROOTS = {
  richText: '/cms/content/path/content/gallery/common/single-image/rich-text-images/',
  standardBanner: '/cms/content/path/content/gallery/common/banners/standard-banners/',
  productBanner: '/cms/content/path/content/gallery/common/product-banners/',
  storefront: '/cms/content/path/content/gallery/common/manufacturers/storefronts/',
};

export function imagePathFromInput(input, root) {
  if (!input.trim() || input === root) return '';
  if (input.startsWith(root) || /^\/(?:cms\/)?content\//.test(input)) return input;
  const suffix = input.replace(/^\/+/, '');
  return suffix ? root + suffix : '';
}
