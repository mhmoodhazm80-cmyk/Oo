// server.ts
import "dotenv/config";
import fs2 from "node:fs";
import path2 from "node:path";
import express2 from "express";

// server/app.ts
import crypto from "node:crypto";
import express from "express";

// src/shared/constants.ts
var STORE_LINKS = {
  address: "\u0627\u0644\u062C\u064A\u0632\u0629 - \u0634\u0627\u0631\u0639 \u0641\u064A\u0635\u0644 - \u0645\u062D\u0637\u0629 \u0627\u0644\u0637\u0627\u0644\u0628\u064A\u0629 - \u062F\u0627\u062E\u0644 \u0641\u0631\u0633\u062A \u0645\u0648\u0644",
  mapsUrl: "https://maps.app.goo.gl/Ni9AF6VPbpEfbjyc6?g_st=ic",
  whatsappCatalog: "https://wa.me/c/201550350200",
  whatsappPhone: "201550350200",
  walletNumber: "01555503088",
  instagram: "https://www.instagram.com/reel/DR2fjIajOQ0/?avpt=NnV3Y3J4OWJtd2Z6",
  tiktok: "https://www.tiktok.com/@mostafa.magic3?_r=1&_t=ZS-9CLa1aaVblK",
  facebook: "https://www.facebook.com/share/1NSs9CVbo6/?mibextid=wwXIfr"
};
var CATEGORY_IMAGES = {
  pranks: "/src/assets/images/cat_pranks_box_1798236704408.jpg",
  "magic-pranks": "/src/assets/images/cat_magic_tricks_1798236704049.jpg",
  "squishy-slime": "/src/assets/images/cat_squishy_slime_1798236705615.jpg",
  "cars-boxed": "/src/assets/images/cat_boxed_cars_1798236705760.jpg",
  "dolls-kitchens": "/src/assets/images/cat_dolls_kitchen_1798236706143.jpg"
};
var CATEGORIES = [
  {
    id: "pranks",
    name: "\u0645\u0642\u0627\u0644\u0628",
    shortName: "\u0645\u0642\u0627\u0644\u0628",
    description: "\u0623\u0642\u0648\u0649 \u0623\u0644\u0639\u0627\u0628 \u0627\u0644\u0645\u0642\u0627\u0644\u0628 \u0627\u0644\u0645\u0636\u062D\u0643\u0629 \u0648\u0627\u0644\u0635\u0646\u0627\u062F\u064A\u0642 \u0627\u0644\u0645\u0641\u0627\u062C\u0626\u0629 \u0644\u0644\u0635\u062D\u0628\u0629 \u0648\u0627\u0644\u0647\u062F\u0627\u064A\u0627.",
    image: CATEGORY_IMAGES.pranks,
    visualType: "photo",
    accentTag: "\u0627\u0644\u0623\u0643\u062B\u0631 \u0637\u0644\u0628\u0627\u064B"
  },
  {
    id: "magic-pranks",
    name: "\u0645\u0642\u0627\u0644\u0628 \u0633\u062D\u0631\u064A\u0629",
    shortName: "\u0645\u0642\u0627\u0644\u0628 \u0633\u062D\u0631\u064A\u0629",
    description: "\u0623\u062F\u0648\u0627\u062A \u062E\u0641\u0629 \u0627\u0644\u064A\u062F \u0648\u0627\u0644\u062E\u062F\u0639 \u0627\u0644\u0633\u062D\u0631\u064A\u0629 \u0627\u0644\u0627\u062D\u062A\u0631\u0627\u0641\u064A\u0629 \u0644\u0644\u0645\u0628\u062A\u062F\u0626\u064A\u0646 \u0648\u0627\u0644\u0645\u062D\u062A\u0631\u0641\u064A\u0646.",
    image: CATEGORY_IMAGES["magic-pranks"],
    visualType: "photo",
    accentTag: "\u062D\u0635\u0631\u064A"
  },
  {
    id: "squishy-slime",
    name: "\u062C\u0645\u064A\u0639 \u0623\u0634\u0643\u0627\u0644 \u0627\u0644\u0627\u0633\u0643\u0648\u0634\u064A \u0648\u0627\u0644\u0633\u0644\u0627\u064A\u0645",
    shortName: "\u0627\u0633\u0643\u0648\u0634\u064A \u0648\u0633\u0644\u0627\u064A\u0645",
    description: "\u0633\u0644\u0627\u064A\u0645 \u0644\u0627\u0645\u0639 \u0648\u0645\u0642\u0631\u0645\u0634 \u0628\u062C\u0645\u064A\u0639 \u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u0645\u0639 \u062A\u0634\u0643\u064A\u0644\u0629 \u0627\u0633\u0643\u0648\u0634\u064A \u0646\u0627\u0639\u0645\u0629 \u0645\u0645\u064A\u0632\u0629.",
    image: CATEGORY_IMAGES["squishy-slime"],
    visualType: "photo",
    accentTag: "\u062A\u0631\u064A\u0646\u062F"
  },
  {
    id: "cars-boxed",
    name: "\u062C\u0645\u064A\u0639 \u0623\u0634\u0643\u0627\u0644 \u0639\u0631\u0628\u064A\u0627\u062A \u0648\u0623\u0644\u0639\u0627\u0628 \u0643\u0628\u064A\u0631\u0629 (\u0639\u0644\u0628)",
    shortName: "\u0639\u0631\u0628\u064A\u0627\u062A \u0648\u0623\u0644\u0639\u0627\u0628 (\u0639\u0644\u0628)",
    description: "\u0639\u0631\u0628\u064A\u0627\u062A \u0631\u064A\u0645\u0648\u062A \u0643\u0646\u062A\u0631\u0648\u0644 \u0648\u0645\u0639\u062F\u0646\u064A\u0629 \u0648\u0623\u0644\u0639\u0627\u0628 \u0628\u0648\u0643\u0633 \u0643\u0628\u064A\u0631\u0629 \u062C\u0627\u0647\u0632\u0629 \u0644\u0644\u0647\u062F\u0627\u064A\u0627.",
    image: CATEGORY_IMAGES["cars-boxed"],
    visualType: "photo",
    accentTag: "\u0628\u0648\u0643\u0633\u0627\u062A \u0647\u062F\u0627\u064A\u0627"
  },
  {
    id: "dolls-kitchens",
    name: "\u062C\u0645\u064A\u0639 \u0623\u0634\u0643\u0627\u0644 \u0639\u0631\u0627\u064A\u0633 \u0648\u0645\u0637\u0627\u0628\u062E \u0643\u0628\u064A\u0631\u0629",
    shortName: "\u0639\u0631\u0627\u064A\u0633 \u0648\u0645\u0637\u0627\u0628\u062E",
    description: "\u0639\u0631\u0627\u064A\u0633 \u0623\u0646\u064A\u0642\u0629 \u0628\u0639\u0644\u0628 \u0639\u0631\u0636 \u0641\u0627\u062E\u0631\u0629 \u0648\u0623\u0637\u0642\u0645 \u0645\u0637\u0627\u0628\u062E \u0623\u0637\u0641\u0627\u0644 \u0643\u0628\u064A\u0631\u0629 \u0645\u062A\u0643\u0627\u0645\u0644\u0629.",
    image: CATEGORY_IMAGES["dolls-kitchens"],
    visualType: "photo",
    accentTag: "\u062A\u0634\u0643\u064A\u0644\u0629 \u0643\u0628\u064A\u0631\u0629"
  },
  {
    id: "cards",
    name: "\u062C\u0645\u064A\u0639 \u0643\u0631\u0648\u062A \u0648\u0644\u0627\u062F\u064A \u0648\u0628\u0646\u0627\u062A\u064A",
    shortName: "\u0643\u0631\u0648\u062A \u0648\u0644\u0627\u062F\u064A \u0648\u0628\u0646\u0627\u062A\u064A",
    description: "\u0643\u0631\u0648\u062A \u062A\u062C\u0645\u064A\u0639 \u0648\u0643\u0648\u062A\u0634\u064A\u0646\u0629 \u0648\u0623\u0644\u0639\u0627\u0628 \u062C\u0645\u0627\u0639\u064A\u0629 \u0644\u0644\u0623\u0648\u0644\u0627\u062F \u0648\u0627\u0644\u0628\u0646\u0627\u062A \u0628\u062C\u0648\u062F\u0629 \u0645\u0645\u062A\u0627\u0632\u0629.",
    visualType: "cards-svg",
    accentTag: "\u0648\u0644\u0627\u062F\u064A \u0648\u0628\u0646\u0627\u062A\u064A"
  },
  {
    id: "accessories",
    name: "\u0631\u0641\u064A\u0639",
    shortName: "\u0631\u0641\u064A\u0639",
    description: "\u0645\u064A\u062F\u0627\u0644\u064A\u0627\u062A\u060C \u0623\u0644\u0639\u0627\u0628 \u062C\u064A\u0628\u060C \u0647\u062F\u0627\u064A\u0627 \u0633\u0631\u064A\u0639\u0629 \u0648\u0631\u0641\u0627\u064A\u0639 \u0645\u062A\u0646\u0648\u0639\u0629 \u0628\u0623\u0633\u0639\u0627\u0631 \u0645\u0645\u064A\u0632\u0629.",
    visualType: "accessories-svg",
    accentTag: "\u0623\u0633\u0639\u0627\u0631 \u0645\u0645\u064A\u0632\u0629"
  }
];
var SHIPPING_ZONES = {
  faisal_giza: { label: "\u0641\u064A\u0635\u0644 / \u0627\u0644\u0637\u0627\u0644\u0628\u064A\u0629 / \u0627\u0644\u062C\u064A\u0632\u0629", eta: "\u062E\u0644\u0627\u0644 \u0646\u0641\u0633 \u0627\u0644\u064A\u0648\u0645" },
  cairo: { label: "\u0627\u0644\u0642\u0627\u0647\u0631\u0629 \u0627\u0644\u0643\u0628\u0631\u0649", eta: "\u062E\u0644\u0627\u0644 24 \u0633\u0627\u0639\u0629" },
  governorates: { label: "\u0628\u0627\u0642\u064A \u0627\u0644\u0645\u062D\u0627\u0641\u0638\u0627\u062A", eta: "\u062E\u0644\u0627\u0644 2 \u0625\u0644\u0649 4 \u0623\u064A\u0627\u0645" }
};
var DEFAULT_SETTINGS = {
  storeName: "\u0645\u0635\u0637\u0641\u0649 \u0633\u0627\u062D\u0631",
  tagline: "\u0639\u0627\u0644\u0645 \u0627\u0644\u0623\u0644\u0639\u0627\u0628 \u0627\u0644\u0633\u062D\u0631\u064A\u0629 \u0648\u0627\u0644\u0645\u0642\u0627\u0644\u0628 \u2014 \u0641\u0631\u0633\u062A \u0645\u0648\u0644 \u0641\u064A\u0635\u0644",
  announcement: "\u0644\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0623\u0648\u0631\u062F\u0631 \u0648\u0633\u0631\u0639\u0629 \u0627\u0644\u062A\u062D\u0636\u064A\u0631 \u062D\u0648\u0644 \u0645\u062D\u0641\u0638\u0629 \u0639\u0644\u0649 01555503088 \xB7 \u062A\u0648\u0635\u064A\u0644 \u0633\u0631\u064A\u0639 \u0644\u062C\u0645\u064A\u0639 \u0627\u0644\u0645\u062D\u0627\u0641\u0638\u0627\u062A",
  walletNumber: STORE_LINKS.walletNumber,
  whatsappNumber: STORE_LINKS.whatsappPhone,
  shippingFees: {
    faisal_giza: 35,
    cairo: 50,
    governorates: 75
  },
  defaultPrepMinutes: 30
};
var INITIAL_PRODUCTS = [
  {
    id: "prod-prank-box",
    name: "\u0635\u0646\u062F\u0648\u0642 \u0627\u0644\u0645\u0641\u0627\u062C\u0623\u0629 \u0627\u0644\u0643\u0644\u0627\u0633\u064A\u0643\u064A \u0644\u0644\u0645\u0642\u0627\u0644\u0628",
    categoryId: "pranks",
    price: 165,
    oldPrice: 210,
    stock: 24,
    featured: true,
    isNew: true,
    description: "\u0635\u0646\u062F\u0648\u0642 \u062E\u0634\u0628\u064A \u0641\u0627\u062E\u0631 \u0628\u062A\u0635\u0645\u064A\u0645 \u0623\u0646\u064A\u0642 \u064A\u062E\u0641\u064A \u0645\u0641\u0627\u062C\u0623\u0629 \u0645\u0636\u062D\u0643\u0629 \u0644\u062D\u0638\u0629 \u0627\u0644\u0641\u062A\u062D\u060C \u0645\u062B\u0627\u0644\u064A \u0644\u0644\u0645\u0642\u0627\u0644\u0628 \u0645\u0639 \u0627\u0644\u0623\u0635\u062F\u0642\u0627\u0621.",
    image: CATEGORY_IMAGES.pranks,
    visualType: "photo",
    badge: "\u0627\u0644\u0623\u0643\u062B\u0631 \u0645\u0628\u064A\u0639\u0627\u064B",
    createdAt: "2026-12-01T10:00:00.000Z"
  },
  {
    id: "prod-prank-gum-buzzer",
    name: "\u0628\u0627\u0643\u062F\u062C \u0645\u0642\u0644\u0628 \u0627\u0644\u0644\u0628\u0627\u0646 + \u062C\u0631\u0633 \u0627\u0644\u064A\u062F \u0627\u0644\u0633\u062D\u0631\u064A",
    categoryId: "pranks",
    price: 95,
    stock: 40,
    featured: true,
    description: "\u0637\u0642\u0645 \u0645\u0642\u0627\u0644\u0628 \u0639\u0645\u0644\u064A \u064A\u0636\u0645 \u0639\u0628\u0648\u0627\u062A \u0644\u0628\u0627\u0646 \u0627\u0644\u062E\u062F\u0639\u0629 \u0645\u0639 \u062C\u0631\u0633 \u0627\u0644\u064A\u062F \u0627\u0644\u0645\u0639\u062F\u0646\u064A \u0627\u0644\u0643\u0644\u0627\u0633\u064A\u0643\u064A \u0644\u0636\u062D\u0643 \u0645\u0636\u0645\u0648\u0646.",
    image: CATEGORY_IMAGES.pranks,
    visualType: "photo",
    createdAt: "2026-12-02T10:00:00.000Z"
  },
  {
    id: "prod-magic-kit-pro",
    name: "\u062D\u0642\u064A\u0628\u0629 \u0645\u0635\u0637\u0641\u0649 \u0633\u0627\u062D\u0631 \u0627\u0644\u0627\u062D\u062A\u0631\u0627\u0641\u064A\u0629",
    categoryId: "magic-pranks",
    price: 380,
    oldPrice: 460,
    stock: 15,
    featured: true,
    isNew: true,
    description: "\u0645\u062C\u0645\u0648\u0639\u0629 \u0645\u062A\u0643\u0627\u0645\u0644\u0629 \u062A\u0636\u0645 \u0627\u0644\u0639\u0635\u0627 \u0627\u0644\u0633\u062D\u0631\u064A\u0629\u060C \u0645\u0646\u062F\u064A\u0644 \u0627\u0644\u062D\u0631\u064A\u0631 \u0627\u0644\u0623\u062D\u0645\u0631\u060C \u062D\u0644\u0642\u0627\u062A \u0627\u0644\u0648\u0635\u0644 \u0627\u0644\u0645\u0639\u062F\u0646\u064A\u0629\u060C \u0648\u0643\u0648\u062A\u0634\u064A\u0646\u0629 \u062E\u062F\u0639 \u0641\u0627\u062E\u0631\u0629.",
    image: CATEGORY_IMAGES["magic-pranks"],
    visualType: "photo",
    badge: "\u062D\u0635\u0631\u064A",
    createdAt: "2026-12-03T10:00:00.000Z"
  },
  {
    id: "prod-magic-rings",
    name: "\u062D\u0644\u0642\u0627\u062A \u0627\u0644\u0648\u0635\u0644 \u0627\u0644\u0645\u0639\u062F\u0646\u064A\u0629 \u0627\u0644\u0633\u062D\u0631\u064A\u0629 (4 \u062D\u0644\u0642\u0627\u062A)",
    categoryId: "magic-pranks",
    price: 220,
    stock: 18,
    featured: false,
    description: "\u062D\u0644\u0642\u0627\u062A \u0633\u062A\u0627\u0646\u0644\u0633 \u0644\u0627\u0645\u0639\u0629 \u0645\u062A\u0648\u0627\u0632\u0646\u0629 \u0644\u0623\u062F\u0627\u0621 \u0623\u0634\u0647\u0631 \u062E\u062F\u0639\u0629 \u0633\u062D\u0631\u064A\u0629 \u0623\u0645\u0627\u0645 \u0627\u0644\u062C\u0645\u0647\u0648\u0631 \u0628\u0633\u0644\u0627\u0633\u0629 \u062A\u0627\u0645\u0629.",
    image: CATEGORY_IMAGES["magic-pranks"],
    visualType: "photo",
    createdAt: "2026-12-04T10:00:00.000Z"
  },
  {
    id: "prod-slime-royal-set",
    name: "\u0645\u062C\u0645\u0648\u0639\u0629 \u0627\u0644\u0633\u0644\u0627\u064A\u0645 \u0627\u0644\u0644\u0627\u0645\u0639 \u0627\u0644\u0641\u0627\u062E\u0631 (4 \u0628\u0631\u0637\u0645\u0627\u0646\u0627\u062A)",
    categoryId: "squishy-slime",
    price: 185,
    oldPrice: 230,
    stock: 32,
    featured: true,
    description: "\u0623\u0631\u0628\u0639\u0629 \u0628\u0631\u0637\u0645\u0627\u0646\u0627\u062A \u0633\u0644\u0627\u064A\u0645 \u0622\u0645\u0646 \u0648\u0645\u0644\u0645\u0633\u0647 \u0646\u0627\u0639\u0645 \u0628\u0623\u0644\u0648\u0627\u0646 \u0627\u0644\u0623\u062D\u0645\u0631 \u0627\u0644\u0644\u0624\u0644\u0624\u064A \u0648\u0627\u0644\u0623\u0628\u064A\u0636 \u0627\u0644\u0644\u0627\u0645\u0639 \u0645\u0639 \u0625\u0643\u0633\u0633\u0648\u0627\u0631\u0627\u062A \u0627\u0633\u0643\u0648\u0634\u064A \u0644\u0637\u064A\u0641\u0629.",
    image: CATEGORY_IMAGES["squishy-slime"],
    visualType: "photo",
    badge: "\u062A\u0631\u064A\u0646\u062F",
    createdAt: "2026-12-05T10:00:00.000Z"
  },
  {
    id: "prod-squishy-pack",
    name: "\u0645\u062C\u0645\u0648\u0639\u0629 \u0627\u0644\u0627\u0633\u0643\u0648\u0634\u064A \u0627\u0644\u0646\u0627\u0639\u0645 \u0627\u0644\u0645\u062A\u0646\u0648\u0639",
    categoryId: "squishy-slime",
    price: 120,
    stock: 50,
    featured: false,
    description: "\u062A\u0634\u0643\u064A\u0644\u0629 \u0645\u062C\u0633\u0645\u0627\u062A \u0627\u0633\u0643\u0648\u0634\u064A \u0628\u0637\u064A\u0626\u0629 \u0627\u0644\u0627\u0631\u062A\u062F\u0627\u062F \u0648\u0645\u0631\u064A\u062D\u0629 \u0644\u0644\u064A\u062F \u0628\u0623\u0634\u0643\u0627\u0644 \u0645\u062D\u0628\u0648\u0628\u0629 \u0644\u0644\u0623\u0637\u0641\u0627\u0644 \u0648\u0627\u0644\u0643\u0628\u0627\u0631.",
    image: CATEGORY_IMAGES["squishy-slime"],
    visualType: "photo",
    createdAt: "2026-12-06T10:00:00.000Z"
  },
  {
    id: "prod-rc-sports-car",
    name: "\u0639\u0631\u0628\u064A\u0629 \u0633\u0628\u0627\u0642 \u0631\u064A\u0645\u0648\u062A \u0643\u0646\u062A\u0631\u0648\u0644 \u062D\u0645\u0631\u0627\u0621 (\u0639\u0644\u0628\u0629 \u0643\u0628\u064A\u0631\u0629)",
    categoryId: "cars-boxed",
    price: 490,
    oldPrice: 590,
    stock: 12,
    featured: true,
    isNew: true,
    description: "\u0633\u064A\u0627\u0631\u0629 \u0633\u0628\u0627\u0642 \u0645\u0642\u0627\u0633 1:12 \u0628\u0633\u0631\u0639\u0629 \u0639\u0627\u0644\u064A\u0629 \u0648\u062A\u062D\u0643\u0645 \u0644\u0627\u0633\u0644\u0643\u064A \u062F\u0642\u064A\u0642 \u062F\u0627\u062E\u0644 \u0639\u0644\u0628\u0629 \u0639\u0631\u0636 \u0623\u0646\u064A\u0642\u0629 \u062C\u0627\u0647\u0632\u0629 \u0644\u0644\u0625\u0647\u062F\u0627\u0621.",
    image: CATEGORY_IMAGES["cars-boxed"],
    visualType: "photo",
    badge: "\u0628\u0648\u0643\u0633 \u0643\u0628\u064A\u0631",
    createdAt: "2026-12-07T10:00:00.000Z"
  },
  {
    id: "prod-diecast-suv",
    name: "\u0633\u064A\u0627\u0631\u0629 \u062F\u0641\u0639 \u0631\u0628\u0627\u0639\u064A \u0645\u0639\u062F\u0646\u064A\u0629 \u0645\u0637\u0641\u064A\u0629 (\u0645\u0642\u0627\u0633 1:18)",
    categoryId: "cars-boxed",
    price: 360,
    stock: 20,
    featured: false,
    description: "\u0645\u062C\u0633\u0645 \u0633\u064A\u0627\u0631\u0629 \u062F\u0641\u0639 \u0631\u0628\u0627\u0639\u064A \u0623\u0633\u0648\u062F \u0645\u0637\u0641\u064A \u0628\u062A\u0641\u0627\u0635\u064A\u0644 \u062F\u0642\u064A\u0642\u0629 \u0648\u0623\u0628\u0648\u0627\u0628 \u062A\u0641\u062A\u062D \u062F\u0627\u062E\u0644 \u0639\u0644\u0628\u0629 \u062A\u062C\u0645\u064A\u0639 \u0641\u0627\u062E\u0631\u0629.",
    image: CATEGORY_IMAGES["cars-boxed"],
    visualType: "photo",
    createdAt: "2026-12-08T10:00:00.000Z"
  },
  {
    id: "prod-kitchen-deluxe",
    name: "\u0645\u0637\u0628\u062E \u0627\u0644\u0623\u0637\u0641\u0627\u0644 \u0627\u0644\u0643\u0628\u064A\u0631 \u0627\u0644\u0645\u0648\u062F\u0631\u0646 (\u0637\u0642\u0645 \u0645\u062A\u0643\u0627\u0645\u0644)",
    categoryId: "dolls-kitchens",
    price: 890,
    oldPrice: 1050,
    stock: 8,
    featured: true,
    description: "\u0645\u0637\u0628\u062E \u0623\u0644\u0639\u0627\u0628 \u0643\u0628\u064A\u0631 \u0628\u0627\u0644\u0644\u0648\u0646 \u0627\u0644\u0623\u0628\u064A\u0636 \u0648\u0627\u0644\u0623\u0633\u0648\u062F \u0645\u0639 \u0623\u0648\u0627\u0646\u064A \u062D\u0645\u0631\u0627\u0621 \u0648\u0641\u0631\u0646 \u0648\u062D\u0648\u0636 \u0639\u0645\u0644\u064A \u0644\u0633\u0627\u0639\u0627\u062A \u0645\u0646 \u0627\u0644\u0644\u0639\u0628 \u0627\u0644\u0645\u0645\u062A\u0639.",
    image: CATEGORY_IMAGES["dolls-kitchens"],
    visualType: "photo",
    badge: "\u062D\u062C\u0645 \u062C\u0627\u0645\u0628\u0648",
    createdAt: "2026-12-09T10:00:00.000Z"
  },
  {
    id: "prod-doll-collector",
    name: "\u0639\u0631\u0648\u0633\u0629 \u0623\u0645\u064A\u0631\u0629 \u0641\u0627\u062E\u0631\u0629 \u0628\u0639\u0644\u0628\u0629 \u0639\u0631\u0636 \u0643\u0628\u064A\u0631\u0629",
    categoryId: "dolls-kitchens",
    price: 340,
    stock: 19,
    featured: false,
    description: "\u0639\u0631\u0648\u0633\u0629 \u0628\u062A\u0641\u0627\u0635\u064A\u0644 \u0645\u0645\u064A\u0632\u0629 \u0648\u0641\u0633\u062A\u0627\u0646 \u0643\u0644\u0627\u0633\u064A\u0643\u064A \u0623\u0646\u064A\u0642 \u062F\u0627\u062E\u0644 \u0639\u0644\u0628\u0629 \u0647\u062F\u0627\u064A\u0627 \u0634\u0641\u0627\u0641\u0629 \u0641\u062E\u0645\u0629.",
    image: CATEGORY_IMAGES["dolls-kitchens"],
    visualType: "photo",
    createdAt: "2026-12-10T10:00:00.000Z"
  },
  {
    id: "prod-cards-boys",
    name: "\u0628\u0627\u0643\u062F\u062C \u0643\u0631\u0648\u062A \u0648\u0644\u0627\u062F\u064A \u0633\u0648\u0628\u0631 (\u062A\u0634\u0643\u064A\u0644\u0629 \u0645\u0645\u064A\u0632\u0629)",
    categoryId: "cards",
    price: 75,
    stock: 60,
    featured: true,
    isNew: true,
    description: "\u0645\u062C\u0645\u0648\u0639\u0629 \u0643\u0631\u0648\u062A \u062A\u062C\u0645\u064A\u0639 \u0648\u062A\u062D\u062F\u064A \u0644\u0644\u0623\u0648\u0644\u0627\u062F \u0628\u0637\u0628\u0627\u0639\u0629 \u0644\u0627\u0645\u0639\u0629 \u0648\u0627\u0636\u062D\u0629 \u0648\u062C\u0648\u062F\u0629 \u0648\u0631\u0642 \u0645\u062A\u064A\u0646\u0629 \u0636\u062F \u0627\u0644\u062A\u0642\u0637\u0639.",
    visualType: "cards-svg",
    badge: "\u0648\u0644\u0627\u062F\u064A",
    createdAt: "2026-12-11T10:00:00.000Z"
  },
  {
    id: "prod-cards-girls",
    name: "\u0628\u0627\u0643\u062F\u062C \u0643\u0631\u0648\u062A \u0628\u0646\u0627\u062A\u064A \u0644\u0627\u0645\u0639\u0629 (\u0625\u0635\u062F\u0627\u0631 \u062E\u0627\u0635)",
    categoryId: "cards",
    price: 75,
    stock: 55,
    featured: false,
    description: "\u0643\u0631\u0648\u062A \u0644\u0639\u0628 \u0648\u062A\u062C\u0645\u064A\u0639 \u0628\u0646\u0627\u062A\u064A \u0628\u062A\u0635\u0627\u0645\u064A\u0645 \u062C\u0630\u0627\u0628\u0629 \u0648\u0623\u0644\u0648\u0627\u0646 \u0632\u0627\u0647\u064A\u0629 \u0645\u062B\u0627\u0644\u064A\u0629 \u0644\u0644\u0647\u062F\u0627\u064A\u0627 \u0648\u0627\u0644\u062A\u0628\u0627\u062F\u0644 \u0628\u064A\u0646 \u0627\u0644\u0635\u062F\u064A\u0642\u0627\u062A.",
    visualType: "cards-svg",
    badge: "\u0628\u0646\u0627\u062A\u064A",
    createdAt: "2026-12-12T10:00:00.000Z"
  },
  {
    id: "prod-acc-pocket-pack",
    name: "\u0628\u0648\u0643\u0633 \u0631\u0641\u0627\u064A\u0639 \u0648\u0623\u0644\u0639\u0627\u0628 \u062C\u064A\u0628 \u0645\u0634\u0643\u0644 (6 \u0642\u0637\u0639)",
    categoryId: "accessories",
    price: 110,
    stock: 45,
    featured: true,
    description: "\u062A\u0634\u0643\u064A\u0644\u0629 \u0645\u062E\u062A\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u0631\u0641\u0627\u064A\u0639\u060C \u0627\u0644\u0645\u064A\u062F\u0627\u0644\u064A\u0627\u062A \u0627\u0644\u062A\u0641\u0627\u0639\u0644\u064A\u0629\u060C \u0648\u0623\u0644\u0639\u0627\u0628 \u0627\u0644\u062C\u064A\u0628 \u0627\u0644\u0633\u0631\u064A\u0639\u0629 \u0628\u0633\u0639\u0631 \u0627\u0642\u062A\u0635\u0627\u062F\u064A.",
    visualType: "accessories-svg",
    badge: "\u0639\u0631\u0636 \u062A\u0648\u0641\u064A\u0631",
    createdAt: "2026-12-13T10:00:00.000Z"
  },
  {
    id: "prod-acc-spinner",
    name: "\u0645\u064A\u062F\u0627\u0644\u064A\u0629 \u0648\u0633\u0628\u064A\u0646\u0631 \u0645\u0639\u062F\u0646\u064A \u0641\u0627\u062E\u0631",
    categoryId: "accessories",
    price: 55,
    stock: 70,
    featured: false,
    description: "\u0631\u0641\u064A\u0639\u0629 \u0623\u0646\u064A\u0642\u0629 \u0648\u0633\u0644\u0633\u0629 \u0627\u0644\u062F\u0648\u0631\u0627\u0646 \u0628\u0627\u0644\u0644\u0648\u0646 \u0627\u0644\u0623\u0633\u0648\u062F \u0648\u0627\u0644\u0623\u062D\u0645\u0631\u060C \u0645\u0646\u0627\u0633\u0628\u0629 \u0644\u0644\u062C\u064A\u0628 \u0648\u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D.",
    visualType: "accessories-svg",
    createdAt: "2026-12-14T10:00:00.000Z"
  }
];
var INITIAL_ORDERS = [
  {
    code: "MS-1042",
    customerName: "\u0623\u062D\u0645\u062F \u0645\u062D\u0645\u0648\u062F (\u0637\u0644\u0628 \u062A\u062C\u0631\u064A\u0628\u064A)",
    phone: "01000000000",
    address: "\u0641\u064A\u0635\u0644 - \u0634\u0627\u0631\u0639 \u0627\u0644\u0639\u0634\u0631\u064A\u0646 \u0628\u062C\u0648\u0627\u0631 \u0641\u0631\u0633\u062A \u0645\u0648\u0644",
    zoneId: "faisal_giza",
    zoneLabel: SHIPPING_ZONES.faisal_giza.label,
    items: [
      {
        productId: "prod-magic-kit-pro",
        name: "\u062D\u0642\u064A\u0628\u0629 \u0645\u0635\u0637\u0641\u0649 \u0633\u0627\u062D\u0631 \u0627\u0644\u0627\u062D\u062A\u0631\u0627\u0641\u064A\u0629",
        price: 380,
        quantity: 1,
        categoryId: "magic-pranks"
      },
      {
        productId: "prod-prank-gum-buzzer",
        name: "\u0628\u0627\u0643\u062F\u062C \u0645\u0642\u0644\u0628 \u0627\u0644\u0644\u0628\u0627\u0646 + \u062C\u0631\u0633 \u0627\u0644\u064A\u062F \u0627\u0644\u0633\u062D\u0631\u064A",
        price: 95,
        quantity: 1,
        categoryId: "pranks"
      }
    ],
    subtotal: 475,
    shippingFee: 35,
    total: 510,
    stage: "preparing",
    estimatedPrepMinutes: 20,
    prepMessage: "\u062C\u0627\u0631\u064A \u062A\u063A\u0644\u064A\u0641 \u062D\u0642\u064A\u0628\u0629 \u0627\u0644\u0633\u0627\u062D\u0631 \u0648\u0641\u062D\u0635 \u0627\u0644\u0642\u0637\u0639 \u0642\u0628\u0644 \u062A\u0633\u0644\u064A\u0645\u0647\u0627 \u0644\u0644\u0645\u0646\u062F\u0648\u0628.",
    walletConfirmed: true,
    createdAt: "2026-12-25T11:30:00.000Z",
    updatedAt: "2026-12-25T12:00:00.000Z"
  }
];
function createInitialDatabase() {
  return {
    version: 1,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    settings: { ...DEFAULT_SETTINGS },
    products: INITIAL_PRODUCTS.map((p) => ({ ...p })),
    orders: INITIAL_ORDERS.map((o) => ({ ...o, items: [...o.items] })),
    adminAuth: null
  };
}
function normalizeEgyptianPhone(phone) {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("20") && digits.length === 12) {
    return "0" + digits.slice(2);
  }
  return digits;
}
function formatOrderWhatsAppMessage(order) {
  const orderLines = order.items.map((item) => `\u2022 ${item.name} \xD7 ${item.quantity} (${item.price * item.quantity} \u062C.\u0645)`).join("\n");
  return [
    "\u0644\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0627\u0648\u0631\u062F\u0631 \u0628\u0631\u062C\u0627\u0621 \u0627\u0631\u0633\u0627\u0644 \u2B07\uFE0F",
    `\u0643\u0648\u062F \u0627\u0644\u0637\u0644\u0628 : ${order.code}`,
    `\u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644 : ${order.customerName}`,
    `\u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644 : ${order.phone}`,
    `\u0627\u0644\u0639\u0646\u0648\u0627\u0646 : ${order.address}`,
    "\u0627\u0644\u0627\u0648\u0631\u062F\u0631 :",
    orderLines,
    `\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0645\u0646\u062A\u062C\u0627\u062A : ${order.subtotal} \u062C.\u0645`,
    `\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0634\u062D\u0646 : ${order.shippingFee} \u062C.\u0645`,
    `\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A : ${order.total} \u062C.\u0645`,
    `\u0644\u062A\u0627\u0643\u064A\u062F \u0627\u0644\u0627\u0648\u0631\u062F\u0631 \u0648\u0633\u0631\u0639\u0629 \u0627\u0644\u062A\u062D\u0636\u064A\u0631 \u062D\u0648\u0644 \u0645\u062D\u0641\u0638\u0647 \u0639\u0644\u064A \u0631\u0642\u0645 \u062F\u0647 ${order.walletNumber}`
  ].join("\n");
}

// server/store.ts
import fs from "node:fs/promises";
import path from "node:path";
var REPO_PATTERN = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;
var BRANCH_PATTERN = /^[A-Za-z0-9._/-]+$/;
function sanitizeDbPath(raw) {
  const candidate = (raw || "data/store-db.json").trim().replace(/^\/+/, "");
  if (!candidate || candidate.includes("..") || !/^[A-Za-z0-9._/-]+\.json$/.test(candidate)) {
    return "data/store-db.json";
  }
  return candidate;
}
function getGitHubConfig() {
  const token = (process.env.GITHUB_TOKEN || "").trim();
  const repo = (process.env.GITHUB_REPO || "").trim();
  const branchRaw = (process.env.GITHUB_BRANCH || "main").trim();
  const branch = BRANCH_PATTERN.test(branchRaw) && !branchRaw.includes("..") ? branchRaw : "main";
  const dbPath = sanitizeDbPath(process.env.GITHUB_DB_PATH);
  if (!token || !repo || !REPO_PATTERN.test(repo)) {
    return null;
  }
  return { token, repo, branch, dbPath };
}
function getLocalFilePath() {
  const rootDir = process.env.VERCEL ? "/tmp" : process.cwd();
  const baseDir = path.resolve(rootDir, "data");
  const relativePath = sanitizeDbPath(process.env.GITHUB_DB_PATH);
  const fileName = path.basename(relativePath);
  const resolvedFile = path.resolve(baseDir, fileName);
  if (!resolvedFile.startsWith(baseDir + path.sep)) {
    throw new Error("Invalid local database path.");
  }
  return { baseDir, resolvedFile, relativePath };
}
var cachedDb = null;
var cachedSha = null;
var lastSyncedAt = null;
var lastError = null;
var writeQueue = Promise.resolve();
function mergeWithDefaults(parsed) {
  const fallback = createInitialDatabase();
  return {
    version: typeof parsed.version === "number" ? parsed.version : fallback.version,
    updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : fallback.updatedAt,
    settings: {
      ...fallback.settings,
      ...parsed.settings || {},
      shippingFees: {
        ...fallback.settings.shippingFees,
        ...parsed.settings?.shippingFees || {}
      }
    },
    products: Array.isArray(parsed.products) ? parsed.products : fallback.products,
    orders: Array.isArray(parsed.orders) ? parsed.orders : fallback.orders,
    adminAuth: parsed.adminAuth ?? null
  };
}
async function fetchFromGitHub(cfg) {
  const encodedPath = cfg.dbPath.split("/").map(encodeURIComponent).join("/");
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${encodedPath}?ref=${encodeURIComponent(
    cfg.branch
  )}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${cfg.token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "mostafa-magic-store"
    }
  });
  if (res.status === 404) {
    return { db: null, sha: null };
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`GitHub read failed (${res.status}): ${errText.slice(0, 180)}`);
  }
  const payload = await res.json();
  if (!payload.content) {
    return { db: null, sha: payload.sha || null };
  }
  const decoded = Buffer.from(payload.content, "base64").toString("utf8");
  const parsed = JSON.parse(decoded);
  return { db: mergeWithDefaults(parsed), sha: payload.sha || null };
}
async function commitToGitHub(cfg, db, sha, commitMessage) {
  const encodedPath = cfg.dbPath.split("/").map(encodeURIComponent).join("/");
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${encodedPath}`;
  const serialized = JSON.stringify(db, null, 2);
  const body = {
    message: commitMessage,
    content: Buffer.from(serialized, "utf8").toString("base64"),
    branch: cfg.branch
  };
  if (sha) {
    body.sha = sha;
  }
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${cfg.token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": "mostafa-magic-store"
    },
    body: JSON.stringify(body)
  });
  if (res.status === 409) {
    throw Object.assign(new Error("GitHub SHA conflict"), { status: 409 });
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`GitHub write failed (${res.status}): ${errText.slice(0, 180)}`);
  }
  const result = await res.json();
  return result.content?.sha || sha;
}
async function readLocalDb() {
  const { baseDir, resolvedFile } = getLocalFilePath();
  await fs.mkdir(baseDir, { recursive: true });
  try {
    const raw = await fs.readFile(resolvedFile, "utf8");
    return mergeWithDefaults(JSON.parse(raw));
  } catch {
    const initial = createInitialDatabase();
    await fs.writeFile(resolvedFile, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
}
async function writeLocalDb(db) {
  const { baseDir, resolvedFile } = getLocalFilePath();
  await fs.mkdir(baseDir, { recursive: true });
  const tempFile = path.resolve(baseDir, `.tmp-${Date.now()}-${Math.random().toString(16).slice(2)}.json`);
  if (!tempFile.startsWith(baseDir + path.sep)) {
    throw new Error("Invalid temporary database path.");
  }
  await fs.writeFile(tempFile, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tempFile, resolvedFile);
}
function getPublicSyncStatus() {
  const cfg = getGitHubConfig();
  return {
    mode: cfg ? "github" : "local",
    configured: Boolean(cfg),
    repoDisplay: cfg ? cfg.repo : null,
    branch: cfg ? cfg.branch : "local",
    dbPath: sanitizeDbPath(process.env.GITHUB_DB_PATH),
    lastSyncedAt,
    lastError
  };
}
async function readDatabase(forceRefresh = false) {
  if (cachedDb && !forceRefresh) {
    return cachedDb;
  }
  const cfg = getGitHubConfig();
  if (cfg) {
    try {
      const { db, sha } = await fetchFromGitHub(cfg);
      if (db) {
        cachedDb = db;
        cachedSha = sha;
      } else {
        const initial = createInitialDatabase();
        const newSha = await commitToGitHub(
          cfg,
          initial,
          sha,
          "Initialize Mostafa Magic store database"
        );
        cachedDb = initial;
        cachedSha = newSha;
      }
      lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
      lastError = null;
      return cachedDb;
    } catch (err) {
      lastError = err instanceof Error ? err.message : "GitHub sync error";
      if (cachedDb) {
        return cachedDb;
      }
      const localDb2 = await readLocalDb();
      cachedDb = localDb2;
      return localDb2;
    }
  }
  const localDb = await readLocalDb();
  cachedDb = localDb;
  lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
  lastError = null;
  return localDb;
}
async function mutateDatabase(mutator, commitMessage = "Update Mostafa Magic store database") {
  const run = async () => {
    const cfg = getGitHubConfig();
    if (cfg) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const fresh = await fetchFromGitHub(cfg).catch((err) => {
          lastError = err instanceof Error ? err.message : "GitHub read error";
          throw err;
        });
        const current = fresh.db ? mergeWithDefaults(fresh.db) : createInitialDatabase();
        const result2 = await mutator(current);
        current.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
        try {
          const nextSha = await commitToGitHub(cfg, current, fresh.sha, commitMessage);
          cachedDb = current;
          cachedSha = nextSha;
          lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
          lastError = null;
          await writeLocalDb(current).catch(() => {
          });
          return result2;
        } catch (err) {
          const status = err?.status;
          if (status === 409 && attempt === 0) {
            continue;
          }
          lastError = err instanceof Error ? err.message : "GitHub write error";
          throw err;
        }
      }
    }
    const localDb = cachedDb ? mergeWithDefaults(cachedDb) : await readLocalDb();
    const result = await mutator(localDb);
    localDb.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    await writeLocalDb(localDb);
    cachedDb = localDb;
    lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
    lastError = null;
    return result;
  };
  const task = writeQueue.then(run, run);
  writeQueue = task.catch(() => {
  });
  return task;
}
async function forceSyncWithGitHub() {
  const cfg = getGitHubConfig();
  if (!cfg) {
    await readDatabase(true);
    return getPublicSyncStatus();
  }
  try {
    const { db, sha } = await fetchFromGitHub(cfg);
    if (db) {
      cachedDb = db;
      cachedSha = sha;
      await writeLocalDb(db).catch(() => {
      });
    } else {
      const source = cachedDb || await readLocalDb();
      const nextSha = await commitToGitHub(
        cfg,
        source,
        sha,
        "Sync Mostafa Magic store database to GitHub"
      );
      cachedDb = source;
      cachedSha = nextSha;
    }
    lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
    lastError = null;
  } catch (err) {
    lastError = err instanceof Error ? err.message : "GitHub sync failed";
    throw err;
  }
  return getPublicSyncStatus();
}

// server/app.ts
var EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32);
var SESSION_TTL_MS = 12 * 60 * 60 * 1e3;
var revokedTokens = /* @__PURE__ */ new Set();
function getSessionSecret() {
  const envSecret = (process.env.SESSION_SECRET || "").trim();
  if (envSecret.length >= 16) {
    return Buffer.from(envSecret, "utf8");
  }
  const derivedSeed = (process.env.ADMIN_PASSWORD || "").trim();
  if (derivedSeed) {
    return crypto.createHash("sha256").update(`mostafa-magic:${derivedSeed}`).digest();
  }
  return EPHEMERAL_FALLBACK_KEY;
}
function createSessionToken() {
  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + SESSION_TTL_MS, nonce: crypto.randomBytes(12).toString("hex") }),
    "utf8"
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function isValidSessionToken(token) {
  if (!token || revokedTokens.has(token)) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof decoded.exp === "number" && Date.now() < decoded.exp;
  } catch {
    return false;
  }
}
function extractBearerToken(req) {
  const auth = req.header("authorization") || "";
  if (!auth.toLowerCase().startsWith("bearer ")) return void 0;
  return auth.slice(7).trim() || void 0;
}
function requireAdmin(req, res, next) {
  const token = extractBearerToken(req);
  if (!isValidSessionToken(token)) {
    res.status(401).json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D. \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0643\u0645." });
    return;
  }
  next();
}
function hashPassword(password, salt) {
  const actualSalt = salt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, actualSalt, 64).toString("hex");
  return { salt: actualSalt, hash: derived };
}
function safeEqualString(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
function isSafeImageUrl(url) {
  if (!url) return true;
  if (url.startsWith("/src/assets/") || url.startsWith("/assets/")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
var VALID_CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id));
var VALID_ZONES = /* @__PURE__ */ new Set(["faisal_giza", "cairo", "governorates"]);
var VALID_STAGES = /* @__PURE__ */ new Set(["pending", "preparing", "with_courier", "delivered"]);
function generateOrderCode(existingCodes) {
  for (let i = 0; i < 40; i++) {
    const num = crypto.randomInt(1e3, 9999);
    const code = `MS-${num}`;
    if (!existingCodes.has(code)) return code;
  }
  return `MS-${Date.now().toString().slice(-6)}`;
}
function createApiApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "1mb" }));
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      envPasswordConfigured: Boolean((process.env.ADMIN_PASSWORD || "").trim()),
      sync: getPublicSyncStatus()
    });
  });
  app.get("/api/storefront", async (_req, res) => {
    try {
      const db = await readDatabase();
      res.json({
        categories: CATEGORIES,
        products: db.products,
        settings: db.settings,
        sync: getPublicSyncStatus()
      });
    } catch {
      res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062A\u062C\u0631 \u062D\u0627\u0644\u064A\u0627\u064B." });
    }
  });
  app.get("/api/github-status", (_req, res) => {
    res.json(getPublicSyncStatus());
  });
  app.post("/api/orders", async (req, res) => {
    try {
      const customerName = String(req.body?.customerName || "").trim();
      const rawPhone = String(req.body?.phone || "").trim();
      const phone = normalizeEgyptianPhone(rawPhone);
      const address = String(req.body?.address || "").trim();
      const zoneId = String(req.body?.zoneId || "faisal_giza");
      const notes = String(req.body?.notes || "").trim().slice(0, 400);
      const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
      if (customerName.length < 2 || customerName.length > 100) {
        res.status(400).json({ error: "\u0645\u0646 \u0641\u0636\u0644\u0643 \u0627\u0643\u062A\u0628 \u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644 \u0628\u0634\u0643\u0644 \u0635\u062D\u064A\u062D." });
        return;
      }
      if (!/^01[0125]\d{8}$/.test(phone) && (phone.length < 8 || phone.length > 15)) {
        res.status(400).json({ error: "\u0645\u0646 \u0641\u0636\u0644\u0643 \u0627\u0643\u062A\u0628 \u0631\u0642\u0645 \u0645\u0648\u0628\u0627\u064A\u0644 \u0635\u062D\u064A\u062D." });
        return;
      }
      if (address.length < 5 || address.length > 300) {
        res.status(400).json({ error: "\u0645\u0646 \u0641\u0636\u0644\u0643 \u0627\u0643\u062A\u0628 \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0628\u0627\u0644\u062A\u0641\u0635\u064A\u0644." });
        return;
      }
      if (!VALID_ZONES.has(zoneId)) {
        res.status(400).json({ error: "\u0645\u0646\u0637\u0642\u0629 \u0627\u0644\u0634\u062D\u0646 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629." });
        return;
      }
      if (rawItems.length === 0 || rawItems.length > 50) {
        res.status(400).json({ error: "\u0627\u0644\u0633\u0644\u0629 \u0641\u0627\u0631\u063A\u0629. \u0623\u0636\u0641 \u0645\u0646\u062A\u062C\u0627\u064B \u0648\u0627\u062D\u062F\u0627\u064B \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644." });
        return;
      }
      const result = await mutateDatabase((db) => {
        const productMap = new Map(db.products.map((p) => [p.id, p]));
        const validatedItems = [];
        for (const entry of rawItems) {
          const pid = String(entry?.productId || "");
          const qty = Number(entry?.quantity || 0);
          if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
            throw Object.assign(new Error("\u0643\u0645\u064A\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 \u0644\u0623\u062D\u062F \u0627\u0644\u0645\u0646\u062A\u062C\u0627\u062A."), { status: 400 });
          }
          const product = productMap.get(pid);
          if (!product) {
            throw Object.assign(new Error("\u0623\u062D\u062F \u0627\u0644\u0645\u0646\u062A\u062C\u0627\u062A \u0644\u0645 \u064A\u0639\u062F \u0645\u062A\u0648\u0641\u0631\u0627\u064B \u0641\u064A \u0627\u0644\u0645\u062A\u062C\u0631."), { status: 400 });
          }
          validatedItems.push({
            productId: product.id,
            name: product.name,
            price: product.price,
            quantity: qty,
            categoryId: product.categoryId
          });
        }
        const subtotal = validatedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const shippingFee = db.settings.shippingFees[zoneId] ?? 50;
        const total = subtotal + shippingFee;
        const existingCodes = new Set(db.orders.map((o) => o.code.toUpperCase()));
        const code = generateOrderCode(existingCodes);
        const now = (/* @__PURE__ */ new Date()).toISOString();
        const newOrder = {
          code,
          customerName,
          phone,
          address,
          zoneId,
          zoneLabel: SHIPPING_ZONES[zoneId].label,
          notes: notes || void 0,
          items: validatedItems,
          subtotal,
          shippingFee,
          total,
          stage: "pending",
          estimatedPrepMinutes: db.settings.defaultPrepMinutes || 30,
          prepMessage: "\u0641\u064A \u0627\u0646\u062A\u0638\u0627\u0631 \u062A\u0623\u0643\u064A\u062F \u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u0645\u062D\u0641\u0638\u0629 \u0644\u0628\u062F\u0621 \u062A\u062D\u0636\u064A\u0631 \u0627\u0644\u0623\u0648\u0631\u062F\u0631 \u0641\u0648\u0631\u0627\u064B.",
          walletConfirmed: false,
          createdAt: now,
          updatedAt: now
        };
        db.orders.unshift(newOrder);
        return {
          order: newOrder,
          walletNumber: db.settings.walletNumber,
          whatsappNumber: db.settings.whatsappNumber
        };
      }, "New customer order");
      const confirmationMessage = formatOrderWhatsAppMessage({
        ...result.order,
        walletNumber: result.walletNumber
      });
      res.status(201).json({
        order: result.order,
        walletNumber: result.walletNumber,
        whatsappNumber: result.whatsappNumber,
        confirmationMessage,
        sync: getPublicSyncStatus()
      });
    } catch (err) {
      const status = err?.status || 500;
      const message = status === 400 && err instanceof Error ? err.message : "\u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0637\u0644\u0628. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649.";
      res.status(status).json({ error: message });
    }
  });
  app.post("/api/orders/track", async (req, res) => {
    try {
      const code = String(req.body?.code || "").trim().toUpperCase();
      const phone = normalizeEgyptianPhone(String(req.body?.phone || "").trim());
      if (!code || !phone) {
        res.status(400).json({ error: "\u0645\u0646 \u0641\u0636\u0644\u0643 \u0627\u0643\u062A\u0628 \u0643\u0648\u062F \u0627\u0644\u0637\u0644\u0628 \u0648\u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644." });
        return;
      }
      const db = await readDatabase(true);
      const match = db.orders.find(
        (order) => order.code.toUpperCase() === code && normalizeEgyptianPhone(order.phone) === phone
      );
      if (!match) {
        res.status(404).json({
          error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0637\u0644\u0628 \u0645\u0637\u0627\u0628\u0642. \u062A\u0623\u0643\u062F \u0645\u0646 \u0643\u0648\u062F \u0627\u0644\u0623\u0648\u0631\u062F\u0631 \u0648\u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644."
        });
        return;
      }
      res.json({
        order: match,
        walletNumber: db.settings.walletNumber
      });
    } catch {
      res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u0645\u0631\u0627\u062C\u0639\u0629 \u062D\u0627\u0644\u0629 \u0627\u0644\u0637\u0644\u0628 \u062D\u0627\u0644\u064A\u0627\u064B." });
    }
  });
  app.get("/api/admin/auth-state", async (_req, res) => {
    try {
      const db = await readDatabase();
      const envConfigured = Boolean((process.env.ADMIN_PASSWORD || "").trim());
      const hasSetupPassword = Boolean(db.adminAuth?.hash && db.adminAuth?.salt);
      res.json({
        envConfigured,
        hasSetupPassword,
        needsFirstRunSetup: !envConfigured && !hasSetupPassword
      });
    } catch {
      res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0627\u0644\u0629 \u0627\u0644\u062F\u062E\u0648\u0644." });
    }
  });
  app.post("/api/admin/setup", async (req, res) => {
    try {
      const envPassword = (process.env.ADMIN_PASSWORD || "").trim();
      if (envPassword) {
        res.status(403).json({
          error: "\u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0627\u0644\u0623\u062F\u0645\u0646 \u0645\u0636\u0628\u0648\u0637\u0629 \u0628\u0627\u0644\u0641\u0639\u0644 \u0645\u0646 \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0633\u064A\u0631\u0641\u0631."
        });
        return;
      }
      const password = String(req.body?.password || "");
      if (password.length < 6 || password.length > 100) {
        res.status(400).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 6 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644." });
        return;
      }
      await mutateDatabase((db) => {
        if (db.adminAuth?.hash && db.adminAuth?.salt) {
          throw Object.assign(new Error("\u062A\u0645 \u0625\u0639\u062F\u0627\u062F \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0627\u0644\u0623\u062F\u0645\u0646 \u0645\u0633\u0628\u0642\u0627\u064B."), { status: 409 });
        }
        const { salt, hash } = hashPassword(password);
        db.adminAuth = {
          salt,
          hash,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        };
      }, "Claim initial admin password");
      res.status(201).json({ token: createSessionToken() });
    } catch (err) {
      const status = err?.status || 500;
      const message = status === 409 && err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u062D\u0627\u0644\u064A\u0627\u064B.";
      res.status(status).json({ error: message });
    }
  });
  app.post("/api/admin/login", async (req, res) => {
    try {
      const password = String(req.body?.password || "");
      if (!password) {
        res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631." });
        return;
      }
      const envPassword = (process.env.ADMIN_PASSWORD || "").trim();
      if (envPassword) {
        if (!safeEqualString(password, envPassword)) {
          res.status(401).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629." });
          return;
        }
        res.json({ token: createSessionToken() });
        return;
      }
      const db = await readDatabase();
      if (!db.adminAuth?.hash || !db.adminAuth?.salt) {
        res.status(409).json({
          error: "\u0644\u0645 \u064A\u062A\u0645 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0627\u0644\u0623\u062F\u0645\u0646 \u0628\u0639\u062F. \u0642\u0645 \u0628\u0625\u0639\u062F\u0627\u062F\u0647\u0627 \u0623\u0648\u0644\u0627\u064B.",
          needsFirstRunSetup: true
        });
        return;
      }
      const attempt = hashPassword(password, db.adminAuth.salt);
      if (!safeEqualString(attempt.hash, db.adminAuth.hash)) {
        res.status(401).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629." });
        return;
      }
      res.json({ token: createSessionToken() });
    } catch {
      res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u062D\u0627\u0644\u064A\u0627\u064B." });
    }
  });
  app.post("/api/admin/logout", (req, res) => {
    const token = extractBearerToken(req);
    if (token) revokedTokens.add(token);
    res.json({ ok: true });
  });
  app.get("/api/admin/dashboard", requireAdmin, async (_req, res) => {
    try {
      const db = await readDatabase(true);
      res.json({
        products: db.products,
        orders: db.orders,
        settings: db.settings,
        sync: getPublicSyncStatus()
      });
    } catch {
      res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0643\u0645." });
    }
  });
  app.post("/api/admin/products", requireAdmin, async (req, res) => {
    try {
      const name = String(req.body?.name || "").trim();
      const categoryId = String(req.body?.categoryId || "");
      const price = Number(req.body?.price);
      const oldPrice = req.body?.oldPrice ? Number(req.body.oldPrice) : void 0;
      const stock = Number(req.body?.stock ?? 0);
      const description = String(req.body?.description || "").trim();
      const badge = String(req.body?.badge || "").trim().slice(0, 32) || void 0;
      const featured = Boolean(req.body?.featured);
      const isNew = Boolean(req.body?.isNew);
      const image = String(req.body?.image || "").trim() || void 0;
      if (name.length < 2 || name.length > 120) {
        res.status(400).json({ error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u062A\u062C \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
        return;
      }
      if (!VALID_CATEGORY_IDS.has(categoryId)) {
        res.status(400).json({ error: "\u0627\u0644\u0642\u0633\u0645 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
        return;
      }
      if (!Number.isFinite(price) || price <= 0) {
        res.status(400).json({ error: "\u0627\u0644\u0633\u0639\u0631 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645\u0627\u064B \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631." });
        return;
      }
      if (!isSafeImageUrl(image)) {
        res.status(400).json({ error: "\u0631\u0627\u0628\u0637 \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
        return;
      }
      const cat = CATEGORIES.find((c) => c.id === categoryId);
      const product = {
        id: `prod-${crypto.randomBytes(4).toString("hex")}`,
        name,
        categoryId,
        price: Math.round(price),
        oldPrice: oldPrice && Number.isFinite(oldPrice) && oldPrice > price ? Math.round(oldPrice) : void 0,
        stock: Number.isFinite(stock) && stock >= 0 ? Math.round(stock) : 0,
        featured,
        isNew,
        description: description || cat.description,
        image: image || cat.image,
        visualType: image ? "photo" : cat.visualType,
        badge,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await mutateDatabase((db) => {
        db.products.unshift(product);
      }, `Add product: ${product.name}`);
      res.status(201).json({ product, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u0645\u0646\u062A\u062C." });
    }
  });
  app.put("/api/admin/products/:id", requireAdmin, async (req, res) => {
    try {
      const id = String(req.params.id || "");
      const updated = await mutateDatabase((db) => {
        const idx = db.products.findIndex((p) => p.id === id);
        if (idx === -1) return null;
        const existing = db.products[idx];
        const name = req.body?.name !== void 0 ? String(req.body.name).trim() : existing.name;
        const categoryId = req.body?.categoryId !== void 0 ? String(req.body.categoryId) : existing.categoryId;
        const price = req.body?.price !== void 0 ? Number(req.body.price) : existing.price;
        const oldPriceRaw = req.body?.oldPrice;
        const stock = req.body?.stock !== void 0 ? Number(req.body.stock) : existing.stock;
        const description = req.body?.description !== void 0 ? String(req.body.description).trim() : existing.description;
        const badge = req.body?.badge !== void 0 ? String(req.body.badge).trim().slice(0, 32) || void 0 : existing.badge;
        const image = req.body?.image !== void 0 ? String(req.body.image).trim() || void 0 : existing.image;
        if (!name || !VALID_CATEGORY_IDS.has(categoryId) || !Number.isFinite(price) || price <= 0) {
          throw Object.assign(new Error("\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0646\u062A\u062C \u063A\u064A\u0631 \u0645\u0643\u062A\u0645\u0644\u0629."), { status: 400 });
        }
        if (!isSafeImageUrl(image)) {
          throw Object.assign(new Error("\u0631\u0627\u0628\u0637 \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D."), { status: 400 });
        }
        const cat = CATEGORIES.find((c) => c.id === categoryId);
        const next = {
          ...existing,
          name,
          categoryId,
          price: Math.round(price),
          oldPrice: oldPriceRaw === "" || oldPriceRaw === null || oldPriceRaw === void 0 ? void 0 : Number(oldPriceRaw) > price ? Math.round(Number(oldPriceRaw)) : void 0,
          stock: Number.isFinite(stock) && stock >= 0 ? Math.round(stock) : existing.stock,
          featured: req.body?.featured !== void 0 ? Boolean(req.body.featured) : existing.featured,
          isNew: req.body?.isNew !== void 0 ? Boolean(req.body.isNew) : existing.isNew,
          description,
          badge,
          image: image || cat.image,
          visualType: image ? "photo" : cat.visualType
        };
        db.products[idx] = next;
        return next;
      }, `Update product ${id}`);
      if (!updated) {
        res.status(404).json({ error: "\u0627\u0644\u0645\u0646\u062A\u062C \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F." });
        return;
      }
      res.json({ product: updated, sync: getPublicSyncStatus() });
    } catch (err) {
      const status = err?.status || 500;
      res.status(status).json({ error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0646\u062A\u062C." });
    }
  });
  app.delete("/api/admin/products/:id", requireAdmin, async (req, res) => {
    try {
      const id = String(req.params.id || "");
      const removed = await mutateDatabase((db) => {
        const before = db.products.length;
        db.products = db.products.filter((p) => p.id !== id);
        return db.products.length < before;
      }, `Delete product ${id}`);
      if (!removed) {
        res.status(404).json({ error: "\u0627\u0644\u0645\u0646\u062A\u062C \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F." });
        return;
      }
      res.json({ ok: true, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u062D\u0630\u0641 \u0627\u0644\u0645\u0646\u062A\u062C." });
    }
  });
  app.put("/api/admin/orders/:code", requireAdmin, async (req, res) => {
    try {
      const code = String(req.params.code || "").toUpperCase();
      const updated = await mutateDatabase((db) => {
        const idx = db.orders.findIndex((o) => o.code.toUpperCase() === code);
        if (idx === -1) return null;
        const existing = db.orders[idx];
        const stage = req.body?.stage !== void 0 ? String(req.body.stage) : existing.stage;
        if (!VALID_STAGES.has(stage)) {
          throw Object.assign(new Error("\u062D\u0627\u0644\u0629 \u0627\u0644\u0637\u0644\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629."), { status: 400 });
        }
        const estimatedPrepMinutes = req.body?.estimatedPrepMinutes !== void 0 ? Math.max(0, Math.min(7200, Math.round(Number(req.body.estimatedPrepMinutes) || 0))) : existing.estimatedPrepMinutes;
        const shippingFee = req.body?.shippingFee !== void 0 ? Math.max(0, Math.round(Number(req.body.shippingFee) || 0)) : existing.shippingFee;
        const prepMessage = req.body?.prepMessage !== void 0 ? String(req.body.prepMessage).trim().slice(0, 300) : existing.prepMessage;
        const walletConfirmed = req.body?.walletConfirmed !== void 0 ? Boolean(req.body.walletConfirmed) : existing.walletConfirmed;
        const next = {
          ...existing,
          stage,
          estimatedPrepMinutes,
          shippingFee,
          total: existing.subtotal + shippingFee,
          prepMessage,
          walletConfirmed,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        db.orders[idx] = next;
        return next;
      }, `Update order ${code}`);
      if (!updated) {
        res.status(404).json({ error: "\u0627\u0644\u0623\u0648\u0631\u062F\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F." });
        return;
      }
      res.json({ order: updated, sync: getPublicSyncStatus() });
    } catch (err) {
      const status = err?.status || 500;
      res.status(status).json({ error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0623\u0648\u0631\u062F\u0631." });
    }
  });
  app.delete("/api/admin/orders/:code", requireAdmin, async (req, res) => {
    try {
      const code = String(req.params.code || "").toUpperCase();
      const removed = await mutateDatabase((db) => {
        const before = db.orders.length;
        db.orders = db.orders.filter((o) => o.code.toUpperCase() !== code);
        return db.orders.length < before;
      }, `Delete order ${code}`);
      if (!removed) {
        res.status(404).json({ error: "\u0627\u0644\u0623\u0648\u0631\u062F\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F." });
        return;
      }
      res.json({ ok: true, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u062D\u0630\u0641 \u0627\u0644\u0623\u0648\u0631\u062F\u0631." });
    }
  });
  app.put("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      const updated = await mutateDatabase((db) => {
        const fees = req.body?.shippingFees || {};
        db.settings = {
          ...db.settings,
          announcement: req.body?.announcement !== void 0 ? String(req.body.announcement).trim().slice(0, 220) : db.settings.announcement,
          walletNumber: req.body?.walletNumber !== void 0 ? String(req.body.walletNumber).trim().slice(0, 25) || db.settings.walletNumber : db.settings.walletNumber,
          defaultPrepMinutes: req.body?.defaultPrepMinutes !== void 0 ? Math.max(5, Math.min(1440, Math.round(Number(req.body.defaultPrepMinutes) || 30))) : db.settings.defaultPrepMinutes,
          shippingFees: {
            faisal_giza: fees.faisal_giza !== void 0 ? Math.max(0, Math.round(Number(fees.faisal_giza) || 0)) : db.settings.shippingFees.faisal_giza,
            cairo: fees.cairo !== void 0 ? Math.max(0, Math.round(Number(fees.cairo) || 0)) : db.settings.shippingFees.cairo,
            governorates: fees.governorates !== void 0 ? Math.max(0, Math.round(Number(fees.governorates) || 0)) : db.settings.shippingFees.governorates
          }
        };
        return db.settings;
      }, "Update store settings");
      res.json({ settings: updated, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A." });
    }
  });
  app.post("/api/admin/sync", requireAdmin, async (_req, res) => {
    try {
      const sync = await forceSyncWithGitHub();
      const db = await readDatabase();
      res.json({ sync, productsCount: db.products.length, ordersCount: db.orders.length });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0631\u062A \u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629 \u0645\u0639 GitHub.",
        sync: getPublicSyncStatus()
      });
    }
  });
  return app;
}

// server.ts
var PORT = Number(process.env.PORT || 3e3);
var isProduction = process.env.NODE_ENV === "production";
async function startServer() {
  const app = createApiApp();
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path2.resolve(process.cwd(), "dist");
    if (fs2.existsSync(distPath)) {
      app.use(express2.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path2.join(distPath, "index.html"));
      });
    }
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Mostafa Magic server running on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
