// Short summaries of published catalogue copy. Never infer ingredients or wear time.
const concepts=new Map([
 ["SV-001", {"name": "Gulab-e-Shahi", "category": "Floral", "copy": "A royal rose-inspired fragrance with an elegant floral character.", "label": "Rose · Elegant floral"}],
 ["SV-002", {"name": "Mogra Mehfil", "category": "Floral", "copy": "Delicate mogra blossoms inspire this fresh and expressive floral fragrance.", "label": "Mogra blossom · Fresh floral"}],
 ["SV-003", {"name": "Mitti Ki Khushboo", "category": "Earthy", "copy": "Inspired by the comforting earthy aroma that follows the first monsoon rain.", "label": "First monsoon rain · Earthy"}],
 ["SV-004", {"name": "Khus-e-Bahar", "category": "Earthy", "copy": "A cool, green, vetiver-inspired fragrance with a grounded, refreshing character.", "label": "Vetiver · Cool green"}],
 ["SV-005", {"name": "Chandan Amrit", "category": "Woody", "copy": "Warm, creamy sandalwood-inspired notes for a calm, comforting fragrance.", "label": "Sandalwood · Warm and creamy"}],
 ["SV-006", {"name": "Oud-e-Sultan", "category": "Woody", "copy": "Rich, deep oud-inspired woods with a bold and distinctive aromatic profile.", "label": "Oud · Deep woods"}],
 ["SV-007", {"name": "Musk Safed", "category": "Musk", "copy": "Soft, clean and powdery musk-inspired notes with an understated elegance.", "label": "Musk · Soft and powdery"}],
 ["SV-008", {"name": "Shahi Shamama", "category": "Spiced", "copy": "A traditional-style aromatic composition inspired by warming spices and herbs.", "label": "Warming spices · Herbs"}],
 ["SV-009", {"name": "Kesar Mahal", "category": "Spiced", "copy": "Saffron-inspired aromatic warmth with a rich, welcoming fragrance character.", "label": "Saffron · Warm spice"}],
 ["SV-010", {"name": "Kewra Noor", "category": "Floral", "copy": "A sweet, luminous kewra-inspired floral fragrance with a refreshing character.", "label": "Kewra · Sweet floral"}],
 ["SV-011", {"name": "Raat Ki Rani", "category": "Floral", "copy": "Inspired by the intoxicating floral character of night-blooming jasmine.", "label": "Night-blooming jasmine · Floral"}],
 ["SV-012", {"name": "Bela-e-Noor", "category": "Floral", "copy": "A luminous, gentle bela blossom-inspired floral fragrance concept.", "label": "Bela blossom · Gentle floral"}],
 ["SV-013", {"name": "Nargis Nazakat", "category": "Floral", "copy": "A graceful nargis-inspired fragrance concept with a soft floral impression.", "label": "Nargis · Soft floral"}],
 ["SV-014", {"name": "Hina-e-Kannauj", "category": "Earthy", "copy": "A traditional henna-inspired aromatic concept with green and earthy warmth.", "label": "Henna · Green and earthy"}],
 ["SV-015", {"name": "Baarish-e-Sahar", "category": "Earthy", "copy": "An early-morning rain-inspired concept evoking cool earth and fresh air.", "label": "Morning rain · Cool earth"}],
 ["SV-016", {"name": "Amber-e-Shahi", "category": "Woody", "copy": "A rich amber-inspired fragrance concept with warm resinous and woody character.", "label": "Amber · Warm resinous woods"}],
 ["SV-017", {"name": "Oud Gulzar", "category": "Woody", "copy": "A luxurious concept pairing oud-inspired depth with a floral garden impression.", "label": "Oud · Floral garden"}],
 ["SV-018", {"name": "Kasturi Noor", "category": "Musk", "copy": "An elegant, soft musk-inspired fragrance concept with a smooth comforting finish.", "label": "Musk · Soft and smooth"}],
 ["SV-019", {"name": "Ilaichi Mehfil", "category": "Spiced", "copy": "A cardamom-inspired aromatic concept with inviting spice and gentle sweetness.", "label": "Cardamom · Gently sweet spice"}],
 ["SV-020", {"name": "Zafran-e-Khas", "category": "Spiced", "copy": "A regal saffron-inspired fragrance concept with a warm, expressive character.", "label": "Saffron · Expressive warmth"}],
]);
export function inspiration(product){
 const entry=concepts.get(product.code);
 if(!entry||product.scentProfile?.trim()||product.fragranceNotes?.trim())return "";
 return product.name===entry.name&&product.category===entry.category&&product.description===entry.copy?entry.label:"";
}
