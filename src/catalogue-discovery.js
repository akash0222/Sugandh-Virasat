// Pure storefront discovery rules. Keep prices hidden when the merchant disables them.
export function visibleStartingPrice(product) {
  if (product?.showPrice !== true) return null;
  const prices = (product.sizes || []).map(size => product.prices?.[size])
    .filter(price => typeof price === "number" && Number.isFinite(price) && price > 0);
  return prices.length ? Math.min(...prices) : null;
}

export function availableForCOD(product) {
  if (product?.showPrice !== true || product?.trackInventory !== true) return false;
  return (product.sizes || []).some(size =>
    product.availability?.[size] === true &&
    typeof product.prices?.[size] === "number" &&
    Number.isFinite(product.prices[size]) && product.prices[size] > 0
  );
}

export function discoverProducts(products, { category = "All", search = "", sort = "default", codOnly = false, minPrice = "", maxPrice = "" } = {}) {
  const term = String(search).trim().toLocaleLowerCase();
  const filtered = products.filter(product =>
    (category === "All" || product.category === category) &&
    (!codOnly || availableForCOD(product)) &&
    ((minPrice === "" && maxPrice === "") || ((price=>price!==null&&(minPrice===""||price>=Number(minPrice))&&(maxPrice===""||price<=Number(maxPrice)))(visibleStartingPrice(product)))) &&
    [product.name, product.notes, product.scentProfile, product.fragranceNotes, product.category, product.code]
      .join(" ").toLocaleLowerCase().includes(term)
  );
  if (sort === "default") return filtered;
  return [...filtered].sort((a, b) => {
    const pa = visibleStartingPrice(a), pb = visibleStartingPrice(b);
    if (sort === "price-asc" || sort === "price-desc") {
      if (pa === null && pb !== null) return 1;
      if (pb === null && pa !== null) return -1;
      if (pa !== null && pb !== null && pa !== pb) return sort === "price-asc" ? pa - pb : pb - pa;
    }
    if (sort === "name") return String(a.name || "").localeCompare(String(b.name || ""));
    if (sort === "featured" && Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
    return products.indexOf(a) - products.indexOf(b);
  });
}
