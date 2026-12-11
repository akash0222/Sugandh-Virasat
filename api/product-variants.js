// Shared checkout and admin catalog taxonomy. A variant is a sellable pack size.
export const ATTAR_SIZES=["3 ml","6 ml","12 ml"];
export const PRODUCT_SIZES={
 Floral:ATTAR_SIZES,Earthy:ATTAR_SIZES,Woody:ATTAR_SIZES,Musk:ATTAR_SIZES,Spiced:ATTAR_SIZES,
 "Rose Water":["100 ml","200 ml","500 ml"],
 "Dhoop Batti":["10 cones","20 cones","20 sticks","40 sticks"],
 Agarbatti:["20 sticks","40 sticks","100 sticks"]
};
export const CATEGORIES=Object.keys(PRODUCT_SIZES);
export const ALL_SIZES=[...new Set(Object.values(PRODUCT_SIZES).flat())];
export const sizesForCategory=category=>PRODUCT_SIZES[category]||[];
export const validVariant=(category,size)=>sizesForCategory(category).includes(size);
