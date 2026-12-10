# Generated fragrance photography deployment

The public catalogue supports ten AI-generated luxury attar concept photographs. The client code maps product codes `SV-001` through `SV-010` to `/products/SV-001.webp` through `/products/SV-010.webp`. The photos are enabled only if a matching `public/products/manifest.json` is present, so deploying code without the binary assets safely retains the existing illustrations.

## Add the photo assets

Download the prepared `Sugandh_Virasat_Photos_Deploy_Ready.zip` from the ChatGPT conversation. Extract it at the **repository root**: it contains the directory `public/products/` with ten optimized WebP files (768 × 768) and `manifest.json`.

Using a local Git clone (Windows PowerShell):

```powershell
# From the repository root:
Expand-Archive -Path "C:\path\to\Sugandh_Virasat_Photos_Deploy_Ready.zip" -DestinationPath . -Force
git add public/products
git commit -m "assets: add ten heritage attar product photographs"
git push origin main
```

If the website code is still in a pull request, merge it before or together with the assets update. The Vercel deployment will then serve all ten photographs with no external image host or Cloudinary requirement.

## Product-to-image mapping

| Code | Name | File |
|---|---|---|
| SV-001 | Gulab-e-Shahi | SV-001.webp |
| SV-002 | Mogra Mehfil | SV-002.webp |
| SV-003 | Mitti Ki Khushboo | SV-003.webp |
| SV-004 | Khus-e-Bahar | SV-004.webp |
| SV-005 | Chandan Amrit | SV-005.webp |
| SV-006 | Oud-e-Sultan | SV-006.webp |
| SV-007 | Musk Safed | SV-007.webp |
| SV-008 | Shahi Shamama | SV-008.webp |
| SV-009 | Kesar Mahal | SV-009.webp |
| SV-010 | Kewra Noor | SV-010.webp |

**Important:** These are AI-generated *concept* photos, not photographs of manufactured goods. The site labels them as digital product concepts. An image URL saved in Admin always takes priority over the shipped illustration.

After deployment, check `https://sugandhvirasat.vercel.app/products/manifest.json` and `https://sugandhvirasat.vercel.app/products/SV-001.webp`, then inspect the full collection at `/#shop`.

No changes to product records, enquiry logic, prices, or authentication are required.
