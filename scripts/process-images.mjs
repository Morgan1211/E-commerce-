#!/usr/bin/env node
/**
 * Builds optimised storefront imagery from the raw image-search downloads.
 * Run: node scripts/process-images.mjs
 */
import sharp from "sharp";
import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";

const SRC = "image-search";
const OUT = "public/images/products";
const CAT_OUT = "public/images/categories";

const MAP = {
  "apple-iphone-15-128gb": [
    "apple-iphone-15-blue-smartphone-product--2.jpg",
    "apple-iphone-15-blue-smartphone-product--1.jpg",
    "apple-iphone-15-blue-smartphone-product--3.jpg",
  ],
  "samsung-galaxy-s24-256gb": [
    "samsung-galaxy-s24-black-smartphone-prod-1.jpg",
    "samsung-galaxy-s24-black-smartphone-prod-3.jpg",
    "samsung-galaxy-s24-black-smartphone-prod-2.jpg",
  ],
  "apple-ipad-air-11-m2": [
    "apple-ipad-air-11-inch-tablet-product-ph-1.jpg",
    "apple-ipad-air-11-inch-tablet-product-ph-2.jpg",
    "apple-ipad-air-11-inch-tablet-product-ph-3.jpg",
  ],
  "macbook-air-13-m3": [
    "macbook-air-m3-midnight-laptop-product-p-3.jpg",
    "macbook-air-m3-midnight-laptop-product-p-1.jpg",
    "macbook-air-m3-midnight-laptop-product-p-2.jpg",
  ],
  "hp-15-core-i5-16gb": [
    "hp-15-laptop-silver-product-photo-white--1.jpg",
    "hp-15-laptop-silver-product-photo-white--2.jpg",
    "hp-15-laptop-silver-product-photo-white--3.webp",
  ],
  "lg-27-4k-monitor": [
    "lg-27-inch-4k-monitor-product-photo-whit-1.jpg",
    "lg-27-inch-4k-monitor-product-photo-whit-2.jpg",
  ],
  "airpods-pro-2-usbc": [
    "apple-airpods-pro-2nd-generation-with-us-1.jpg",
    "apple-airpods-pro-2nd-generation-with-us-3.jpg",
  ],
  "jbl-tune-770nc": [
    "jbl-tune-770nc-wireless-headphones-produ-2.png",
    "jbl-tune-770nc-wireless-headphones-produ-1.webp",
    "jbl-tune-770nc-wireless-headphones-produ-3.jpg",
  ],
  "sony-wh-1000xm5": [
    "sony-wh-1000xm5-headphones-black-product-3.jpg",
    "sony-wh-1000xm5-headphones-black-product-2.jpg",
  ],
  "samsung-55-crystal-uhd": [
    "samsung-55-inch-crystal-uhd-4k-smart-tv--1.jpg",
    "samsung-55-inch-crystal-uhd-4k-smart-tv--2.jpg",
    "samsung-55-inch-crystal-uhd-4k-smart-tv--3.jpg",
  ],
  "lg-43-uhd-smart-tv": [
    "lg-43-inch-4k-smart-tv-product-photo-whi-2.jpg",
    "lg-43-inch-4k-smart-tv-product-photo-whi-1.webp",
    "lg-43-inch-4k-smart-tv-product-photo-whi-3.jpg",
  ],
  "chromecast-google-tv-4k": [
    "google-chromecast-with-google-tv-4k-remo-2.jpg",
    "google-chromecast-with-google-tv-4k-remo-1.jpg",
    "google-chromecast-with-google-tv-4k-remo-3.jpg",
  ],
  "nasco-200l-fridge": [
    "double-door-refrigerator-200-litre-produ-3.jpg",
    "double-door-refrigerator-200-litre-produ-2.jpg",
  ],
  "midea-8kg-washing-machine": ["gen-washing-machine.jpg"],
  "binatone-standing-fan": [
    "18-inch-standing-fan-product-photo-white-3.jpg",
    "18-inch-standing-fan-product-photo-white-1.jpg",
    "18-inch-standing-fan-product-photo-white-2.jpg",
  ],
  "ninja-professional-blender": [
    "ninja-professional-blender-1000w-product-3.jpg",
    "ninja-professional-blender-1000w-product-2.jpg",
    "ninja-professional-blender-1000w-product-1.jpg",
  ],
  "tefal-5l-air-fryer": [
    "air-fryer-5-litre-product-photo-white-ba-1.jpg",
    "air-fryer-5-litre-product-photo-white-ba-3.jpg",
    "air-fryer-5-litre-product-photo-white-ba-2.jpg",
  ],
  "philips-1-7l-kettle": [
    "stainless-steel-electric-kettle-1-7-litr-1.jpg",
    "stainless-steel-electric-kettle-1-7-litr-2.jpg",
    "stainless-steel-electric-kettle-1-7-litr-3.jpg",
  ],
  "nike-air-max-90": [
    "nike-air-max-90-sneakers-product-photo-w-2.jpg",
    "nike-air-max-90-sneakers-product-photo-w-1.jpg",
    "nike-air-max-90-sneakers-product-photo-w-3.jpg",
  ],
  "casio-edifice-watch": [
    "casio-edifice-chronograph-stainless-stee-1.jpg",
    "casio-edifice-chronograph-stainless-stee-2.jpg",
    "casio-edifice-chronograph-stainless-stee-3.jpg",
  ],
  "leather-laptop-backpack": [
    "brown-leather-laptop-backpack-product-ph-3.jpg",
    "brown-leather-laptop-backpack-product-ph-2.jpg",
    "brown-leather-laptop-backpack-product-ph-1.jpg",
  ],
  "cerave-hydrating-cleanser": [
    "cerave-hydrating-facial-cleanser-bottle--2.jpg",
    "cerave-hydrating-facial-cleanser-bottle--1.jpg",
    "cerave-hydrating-facial-cleanser-bottle--3.jpg",
  ],
  "ionic-hair-dryer-2200w": [
    "professional-ionic-hair-dryer-product-ph-1.jpg",
    "professional-ionic-hair-dryer-product-ph-2.jpg",
    "professional-ionic-hair-dryer-product-ph-3.jpg",
  ],
  "nivea-body-lotion": [
    "nivea-nourishing-body-lotion-bottle-prod-1.webp",
    "nivea-nourishing-body-lotion-bottle-prod-3.jpg",
    "nivea-nourishing-body-lotion-bottle-prod-2.webp",
  ],
  "milo-800g-tin": [
    "nestle-milo-chocolate-drink-tin-product--1.jpg",
    "nestle-milo-chocolate-drink-tin-product--2.webp",
    "nestle-milo-chocolate-drink-tin-product--3.jpg",
  ],
  "jasmine-rice-5kg": [
    "jasmine-rice-5kg-bag-product-photo-white-3.webp",
    "jasmine-rice-5kg-bag-product-photo-white-1.jpg",
    "jasmine-rice-5kg-bag-product-photo-white-2.webp",
  ],
  "frytol-oil-5l": [
    "vegetable-cooking-oil-5-litre-jerrycan-p-2.jpg",
    "vegetable-cooking-oil-5-litre-jerrycan-p-1.jpg",
    "vegetable-cooking-oil-5-litre-jerrycan-p-3.jpg",
  ],
  "playstation-5-slim": [
    "playstation-5-slim-console-product-photo-2.jpg",
    "playstation-5-slim-console-product-photo-3.jpg",
    "playstation-5-slim-console-product-photo-1.jpg",
  ],
  "xbox-wireless-controller": [
    "xbox-wireless-controller-carbon-black-pr-3.jpg",
    "xbox-wireless-controller-carbon-black-pr-1.jpg",
    "xbox-wireless-controller-carbon-black-pr-2.jpg",
  ],
  "logitech-g335-headset": [
    "logitech-g335-gaming-headset-product-pho-1.webp",
    "logitech-g335-gaming-headset-product-pho-3.jpg",
    "logitech-g335-gaming-headset-product-pho-2.png",
  ],
  "pampers-baby-dry-size-3": ["gen-pampers.jpg"],
  "chicco-bottle-set": [
    "baby-feeding-bottles-set-product-photo-w-1.jpg",
    "baby-feeding-bottles-set-product-photo-w-2.jpg",
    "baby-feeding-bottles-set-product-photo-w-3.jpg",
  ],
  "compact-travel-stroller": [
    "compact-travel-baby-stroller-product-pho-2.jpg",
    "compact-travel-baby-stroller-product-pho-3.jpg",
    "compact-travel-baby-stroller-product-pho-1.jpg",
  ],
  "nike-pro-yoga-mat": [
    "yoga-mat-rolled-product-photo-white-back-3.jpg",
    "yoga-mat-rolled-product-photo-white-back-1.jpg",
    "yoga-mat-rolled-product-photo-white-back-2.jpg",
  ],
  "adjustable-dumbbell-set-20kg": [
    "adjustable-dumbbell-set-20kg-product-pho-2.jpg",
    "adjustable-dumbbell-set-20kg-product-pho-3.jpg",
    "adjustable-dumbbell-set-20kg-product-pho-1.webp",
  ],
  "adidas-runfalcon-3": [
    "adidas-runfalcon-running-shoes-product-p-1.jpg",
    "adidas-runfalcon-running-shoes-product-p-2.jpg",
    "adidas-runfalcon-running-shoes-product-p-3.jpg",
  ],
};

const CATEGORY_COVERS = {
  phones: "apple-iphone-15-128gb",
  computers: "macbook-air-13-m3",
  audio: "airpods-pro-2-usbc",
  tvs: "samsung-55-crystal-uhd",
  appliances: "nasco-200l-fridge",
  kitchen: "tefal-5l-air-fryer",
  fashion: "nike-air-max-90",
  beauty: "cerave-hydrating-cleanser",
  supermarket: "milo-800g-tin",
  gaming: "playstation-5-slim",
  baby: "compact-travel-stroller",
  sports: "adjustable-dumbbell-set-20kg",
};

const MISSING = [];
const available = new Set(await readdir(SRC));

async function toWhiteJpg(input, output, size = 900) {
  await sharp(input)
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 84, progressive: true, mozjpeg: true })
    .toFile(output);
}

await mkdir(OUT, { recursive: true });
await mkdir(CAT_OUT, { recursive: true });

let count = 0;
for (const [slug, files] of Object.entries(MAP)) {
  let index = 0;
  for (const file of files) {
    if (!available.has(file)) {
      MISSING.push(`${slug} → ${file}`);
      continue;
    }
    index += 1;
    await toWhiteJpg(path.join(SRC, file), path.join(OUT, `${slug}-${index}.jpg`));
    count += 1;
  }
  if (index === 0) console.warn(`! no images for ${slug}`);
}

for (const [name, slug] of Object.entries(CATEGORY_COVERS)) {
  const source = path.join(OUT, `${slug}-1.jpg`);
  try {
    await sharp(source)
      .resize({ width: 900, height: 700, fit: "cover", position: "center" })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 82, progressive: true, mozjpeg: true })
      .toFile(path.join(CAT_OUT, `${name}.jpg`));
  } catch {
    console.warn(`! missing category cover source for ${name}`);
  }
}

// Optimise generated brand art.
for (const file of ["hero-1.jpg", "hero-2.jpg", "promo-electronics.jpg", "promo-fashion.jpg", "promo-appliances.jpg", "ako-rider.jpg"]) {
  const target = path.join("public/images/brand", file);
  try {
    const buffer = await sharp(target).resize({ width: 2200, withoutEnlargement: true }).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
    await sharp(buffer).toFile(`${target}.tmp`);
    await sharp(`${target}.tmp`).toFile(target);
  } catch (error) {
    console.warn(`! brand optimise failed for ${file}: ${error.message}`);
  }
}

console.log(`processed ${count} product images`);
if (MISSING.length) console.log("missing:", MISSING);
