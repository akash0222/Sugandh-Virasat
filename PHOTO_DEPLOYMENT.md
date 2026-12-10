# SUGANDH VIRASAT — Published Product Photographs

The catalogue includes ten AI-generated luxury attar bottle concept photographs, bundled directly in the repository at `public/products/SV-001.webp` through `public/products/SV-010.webp`. Each image is a 768 × 768 optimized WebP. No external image service or Cloudinary configuration is needed to display these shipped product concepts.

| Code | Fragrance |
|---|---|
| SV-001 | Gulab-e-Shahi |
| SV-002 | Mogra Mehfil |
| SV-003 | Mitti Ki Khushboo |
| SV-004 | Khus-e-Bahar |
| SV-005 | Chandan Amrit |
| SV-006 | Oud-e-Sultan |
| SV-007 | Musk Safed |
| SV-008 | Shahi Shamama |
| SV-009 | Kesar Mahal |
| SV-010 | Kewra Noor |

The manifest at `public/products/manifest.json` contains the available product codes. When a code is present, the public site renders its bundled photo. If an image fails, the site uses a compact locally stored photo sprite and, for unknown products, the original brand illustration. An image URL supplied via Admin always takes priority over bundled concepts.

These are **AI-generated digital product concepts**, not actual manufactured product photography. Do not represent them as photographs of the final supplied goods or claim their pictured packaging is in stock. Price-free catalogue, existing products and customer enquiries are unchanged.

Verification:
1. Run `npm test` and `npm run build`.
2. Open `https://sugandhvirasat.vercel.app/products/manifest.json`.
3. Open `https://sugandhvirasat.vercel.app/products/SV-001.webp` and `https://sugandhvirasat.vercel.app/products/SV-010.webp`.
4. Check all ten products in `https://sugandhvirasat.vercel.app/#shop`, including product modals and mobile presentation.
5. Test a selected-product enquiry to ensure catalogue updates have not changed the existing form.

You can later replace these concept photographs in Admin with photos of manufactured products, or commit revised bundled WebP images with the same filenames.
