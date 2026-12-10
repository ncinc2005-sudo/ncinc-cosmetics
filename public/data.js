// Catalogue data. Categories and products here are SAMPLE content: replace with real products.
window.NC = {
  categories: [
    {
      slug: 'cosmetics', name: 'Cosmetics', tagline: 'Your everyday glow',
      subs: [
        ['lips', 'Lips'], ['eyes', 'Eyes'], ['face', 'Face'],
        ['skincare', 'Skincare'], ['hair-body', 'Hair & Body'], ['tools-brushes', 'Tools & Brushes'],
      ],
    },
    {
      slug: 'perfumes', name: 'Perfumes', tagline: 'Scents that linger',
      subs: [
        ['womens', "Women's"], ['mens', "Men's"], ['unisex', 'Unisex'],
        ['oud-arabian', 'Oud & Arabian'], ['perfume-gift-sets', 'Perfume Gift Sets'], ['body-mists', 'Body Mists'],
      ],
    },
    {
      slug: 'jewelry', name: 'Jewelry', tagline: 'The finishing touch',
      subs: [
        ['earrings', 'Earrings'], ['necklaces', 'Necklaces'], ['bracelets', 'Bracelets'],
        ['rings', 'Rings'], ['anklets', 'Anklets'], ['jewelry-sets', 'Jewelry Sets'],
      ],
    },
    {
      slug: 'gifts', name: 'Gifts', tagline: 'Something to be remembered by',
      subs: [
        ['for-her', 'For Her'], ['for-him', 'For Him'], ['gift-sets', 'Gift Sets'],
        ['under-50', 'Under $50'], ['luxury-gifts', 'Luxury Gifts'], ['gift-cards', 'Gift Cards'],
      ],
    },
  ],
  // [id, name, category, subcategory, price, description]
  products: [
    ['velvet-matte-lipstick', 'Velvet Matte Lipstick', 'cosmetics', 'lips', 22, 'A comfortable matte finish with rich, even colour.'],
    ['rose-tint-lip-oil', 'Rose Tint Lip Oil', 'cosmetics', 'lips', 18, 'A glossy, lightly tinted oil that keeps lips soft.'],
    ['soft-focus-eyeshadow-palette', 'Soft Focus Eyeshadow Palette', 'cosmetics', 'eyes', 34, 'Nine blendable shades from soft neutrals to deep tones.'],
    ['lash-lift-mascara', 'Lash Lift Mascara', 'cosmetics', 'eyes', 19, 'Lengthens and separates without clumping.'],
    ['skin-veil-foundation', 'Skin Veil Foundation', 'cosmetics', 'face', 32, 'Light, buildable coverage with a natural finish.'],
    ['petal-blush-duo', 'Petal Blush Duo', 'cosmetics', 'face', 24, 'Two coordinating blushes for a fresh flush of colour.'],
    ['dew-drop-serum', 'Dew Drop Hydrating Serum', 'cosmetics', 'skincare', 42, 'A lightweight serum that leaves skin hydrated and smooth.'],
    ['silk-body-butter', 'Silk Body Butter', 'cosmetics', 'hair-body', 28, 'A rich, quick-absorbing butter for soft skin.'],
    ['everyday-brush-set', 'Everyday Brush Set', 'cosmetics', 'tools-brushes', 36, 'Five brushes covering face and eyes, with a storage pouch.'],

    ['no-04-eau-de-parfum', 'No. 04 Eau de Parfum', 'perfumes', 'womens', 78, 'Soft florals over warm amber and musk.'],
    ['harbour-eau-de-toilette', 'Harbour Eau de Toilette', 'perfumes', 'mens', 64, 'Fresh citrus and cedar for everyday wear.'],
    ['common-ground-unisex', 'Common Ground', 'perfumes', 'unisex', 70, 'A calm blend of tea, vetiver and white woods.'],
    ['midnight-oud-attar', 'Midnight Oud', 'perfumes', 'oud-arabian', 95, 'Deep oud with saffron and sweet resin.'],
    ['discovery-perfume-set', 'Discovery Perfume Set', 'perfumes', 'perfume-gift-sets', 58, 'Four travel-size fragrances in a keepsake box.'],
    ['peony-body-mist', 'Peony Body Mist', 'perfumes', 'body-mists', 26, 'A light, fresh mist for all-day softness.'],

    ['sculpted-hoop-earrings', 'Sculpted Hoop Earrings', 'jewelry', 'earrings', 38, 'Lightweight gold-tone hoops with a sculpted shape.'],
    ['pearl-drop-earrings', 'Pearl Drop Earrings', 'jewelry', 'earrings', 29, 'Freshwater-look pearls on a delicate drop.'],
    ['fine-link-necklace', 'Fine Link Necklace', 'jewelry', 'necklaces', 45, 'A fine chain that layers easily or stands alone.'],
    ['everyday-charm-bracelet', 'Everyday Charm Bracelet', 'jewelry', 'bracelets', 34, 'An adjustable bracelet with three small charms.'],
    ['stacking-ring-trio', 'Stacking Ring Trio', 'jewelry', 'rings', 32, 'Three slim rings made to be worn together.'],
    ['seaside-anklet', 'Seaside Anklet', 'jewelry', 'anklets', 21, 'A delicate adjustable anklet with tiny shell charms.'],
    ['luna-jewelry-set', 'Luna Jewelry Set', 'jewelry', 'jewelry-sets', 68, 'Matching necklace and earrings in a gift box.'],

    ['blush-glow-gift-set', 'Blush & Glow Gift Set', 'gifts', 'for-her', 54, 'A lip tint, blush duo and body butter in a keepsake box.'],
    ['signature-cologne-set', 'Signature Cologne Set', 'gifts', 'for-him', 62, 'A fresh cologne with matching body wash, gift boxed.'],
    ['pamper-gift-set', 'Pamper Gift Set', 'gifts', 'gift-sets', 46, 'A little ritual of skincare favourites, ready to give.'],
    ['mini-treasures-box', 'Mini Treasures Box', 'gifts', 'under-50', 29, 'Three travel-size favourites wrapped and ready.'],
    ['golden-hour-luxury-box', 'Golden Hour Luxury Box', 'gifts', 'luxury-gifts', 120, 'Perfume, a gold-tone necklace and a silk pouch in a premium box.'],
    ['nc-gift-card', 'NC Gift Card', 'gifts', 'gift-cards', 50, 'Let them choose their own favourites.'],
  ].map(([id, name, category, sub, price, description]) => ({ id, name, category, sub, price, description })),
};

// Photos for the featured items (files live in /images)
(function () {
  const cat = { cosmetics: '/images/cosmetics.jpg', perfumes: '/images/perfume.jpg', jewelry: '/images/hoops.jpg', gifts: '/images/gifts.svg' };
  window.NC.categories.forEach((c) => { c.image = cat[c.slug]; });
  const prod = {
    'velvet-matte-lipstick': '/images/cosmetics.jpg',
    'no-04-eau-de-parfum': '/images/perfume.jpg',
    'sculpted-hoop-earrings': '/images/hoops.jpg',
  };
  window.NC.products.forEach((p) => { if (prod[p.id]) p.image = prod[p.id]; });
})();
