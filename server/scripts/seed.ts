import dotenv from "dotenv";
dotenv.config();

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/config/db";
import { categoriesTable, postsTable, productsTable, usersTable } from "../src/config/schema";

const image = (id: string, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

const categories = [
  {
    name: "Sepatu Lari",
    slug: "sepatu-lari",
    description: "Sepatu lari ringan dan responsif untuk harian hingga balapan.",
    imageUrl: image("photo-1542291026-7eec264c27ff"),
  },
  {
    name: "Kaos Olahraga",
    slug: "kaos-olahraga",
    description: "Jersey lari breathable dengan potongan nyaman untuk mobilitas penuh.",
    imageUrl: image("photo-1521572163474-6864f9cf17ab"),
  },
  {
    name: "Celana Lari",
    slug: "celana-lari",
    description: "Celana pendek lari dengan fabric cepat kering dan ruang gerak optimal.",
    imageUrl: image("photo-1506629082955-511b1aa562c8"),
  },
  {
    name: "Kaos Kaki",
    slug: "kaos-kaki",
    description: "Kaos kaki olahraga dengan bantalan dan sirkulasi udara yang baik.",
    imageUrl: image("photo-1586350977771-b3b0abd50c82"),
  },
  {
    name: "Topi Olahraga",
    slug: "topi-olahraga",
    description: "Topi lari ringan dengan perlindungan matahari dan sistem ventilasi.",
    imageUrl: image("photo-1521369909029-2afed882baee"),
  },
  {
    name: "Tas Pinggang",
    slug: "tas-pinggang",
    description: "Running waist bag kompak untuk menyimpan ponsel dan kebutuhan essensial.",
    imageUrl: image("photo-1553062407-98eeb64c6a62"),
  },
  {
    name: "Botol Minum",
    slug: "botol-minum",
    description: "Botol olahraga praktis dan aman untuk menjaga hidrasi saat berlari.",
    imageUrl: image("photo-1602143407151-7111542de6e8"),
  },
  {
    name: "Aksesoris",
    slug: "aksesoris",
    description: "Perlengkapan pendukung lari agar setiap sesi lebih nyaman.",
    imageUrl: image("photo-1571019613454-1cb2f99b2d8b"),
  },
];

type SeedProduct = {
  name: string;
  slug: string;
  categorySlug: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  soldCount: number;
  imageUrl: string;
  gallery?: string[];
  sizes?: string[];
  badge?: "new" | "best" | "sale";
  isFeatured?: boolean;
};

const products: SeedProduct[] = [
  {
    name: "Velocity Pro Runner",
    slug: "velocity-pro-runner",
    categorySlug: "sepatu-lari",
    description:
      "Sepatu lari harian dengan midsole responsif dan upper mesh ringan. Dirancang untuk menjaga kenyamanan dari kilometer pertama hingga finishes.",
    price: 899000,
    compareAtPrice: 1099000,
    stock: 24,
    soldCount: 128,
    imageUrl: image("photo-1542291026-7eec264c27ff"),
    gallery: [image("photo-1600185365926-3a2ce3cdb9eb"), image("photo-1595950653106-6c9ebd614d3a")],
    sizes: ["39", "40", "41", "42", "43", "44"],
    badge: "best",
    isFeatured: true,
  },
  {
    name: "Aero Tempo Light",
    slug: "aero-tempo-light",
    categorySlug: "sepatu-lari",
    description:
      "Sepatu tempo yang sangat ringan dengan grip stabil untuk latihan cepat dan balapan jarak menengah.",
    price: 1199000,
    stock: 18,
    soldCount: 86,
    imageUrl: image("photo-1600185365926-3a2ce3cdb9eb"),
    gallery: [image("photo-1542291026-7eec264c27ff")],
    sizes: ["39", "40", "41", "42", "43"],
    badge: "new",
    isFeatured: true,
  },
  {
    name: "Daily Stride Cushion",
    slug: "daily-stride-cushion",
    categorySlug: "sepatu-lari",
    description:
      "Bantalan empuk dan stabil untuk pemula yang ingin berlari nyaman di aspal maupun treadmill.",
    price: 749000,
    compareAtPrice: 849000,
    stock: 32,
    soldCount: 64,
    imageUrl: image("photo-1595950653106-6c9ebd614d3a"),
    sizes: ["38", "39", "40", "41", "42", "43", "44"],
    badge: "sale",
  },
  {
    name: "Runstore Performance Jersey",
    slug: "runstore-performance-jersey",
    categorySlug: "kaos-olahraga",
    description:
      "Jersey lari pria dengan kain quick-dry, jahitan flatlock, dan potongan atletis yang tidak membatasi gerak.",
    price: 229000,
    stock: 60,
    soldCount: 214,
    imageUrl: image("photo-1521572163474-6864f9cf17ab"),
    gallery: [image("photo-1503342217505-b0a15ec3261c")],
    sizes: ["S", "M", "L", "XL", "XXL"],
    badge: "best",
    isFeatured: true,
  },
  {
    name: "Night Run Reflective Tee",
    slug: "night-run-reflective-tee",
    categorySlug: "kaos-olahraga",
    description:
      "Kaos lari dengan detail reflektif untuk visibilitas ekstra saat berlari pagi atau malam hari.",
    price: 269000,
    compareAtPrice: 319000,
    stock: 38,
    soldCount: 92,
    imageUrl: image("photo-1503342217505-b0a15ec3261c"),
    sizes: ["S", "M", "L", "XL"],
    badge: "new",
  },
  {
    name: "Pace Flex Running Shorts",
    slug: "pace-flex-running-shorts",
    categorySlug: "celana-lari",
    description:
      "Celana pendek lari dengan bahan ringan, cepat kering, dan poket aman untuk kunci atau kartu.",
    price: 189000,
    stock: 54,
    soldCount: 176,
    imageUrl: image("photo-1506629082955-511b1aa562c8"),
    gallery: [image("photo-1517836357463-d25dfeac3438")],
    sizes: ["S", "M", "L", "XL"],
    badge: "best",
    isFeatured: true,
  },
  {
    name: "Trail Motion 2-in-1 Shorts",
    slug: "trail-motion-2-in-1-shorts",
    categorySlug: "celana-lari",
    description:
      "Model 2-in-1 dengan lapisan dalam yang nyaman dan outer shell yang longgar untuk lari trail.",
    price: 249000,
    stock: 27,
    soldCount: 73,
    imageUrl: image("photo-1517836357463-d25dfeac3438"),
    sizes: ["S", "M", "L", "XL"],
    badge: "new",
  },
  {
    name: "Cushion Crew Running Socks",
    slug: "cushion-crew-running-socks",
    categorySlug: "kaos-kaki",
    description:
      "Kaos kaki lari dengan bantalan tumit, kain menyerap keringat, dan fitur anti-slip.",
    price: 79000,
    compareAtPrice: 99000,
    stock: 120,
    soldCount: 302,
    imageUrl: image("photo-1586350977771-b3b0abd50c82"),
    sizes: ["S", "M", "L"],
    badge: "sale",
  },
  {
    name: "Airflow Performance Cap",
    slug: "airflow-performance-cap",
    categorySlug: "topi-olahraga",
    description:
      "Topi lari ringan dengan panel ventilasi dan visor yang melindungi dari sinar matahari.",
    price: 139000,
    stock: 45,
    soldCount: 118,
    imageUrl: image("photo-1521369909029-2afed882baee"),
    sizes: ["Free Size"],
    isFeatured: true,
  },
  {
    name: "Sprint Waist Pack",
    slug: "sprint-waist-pack",
    categorySlug: "tas-pinggang",
    description:
      "Tas pinggang ramping dengan tali elastis dan kompartemen untuk ponsel, kartu, dan gel energi.",
    price: 169000,
    stock: 41,
    soldCount: 96,
    imageUrl: image("photo-1553062407-98eeb64c6a62"),
    sizes: ["Free Size"],
    badge: "new",
  },
  {
    name: "Hydro 750 Sport Bottle",
    slug: "hydro-750-sport-bottle",
    categorySlug: "botol-minum",
    description:
      "Botol minum 750 ml dengan tutup anti-tumpah dan pegangan ergonomis untuk aktivitas lari.",
    price: 95000,
    stock: 85,
    soldCount: 142,
    imageUrl: image("photo-1602143407151-7111542de6e8"),
    sizes: ["750 ml"],
  },
  {
    name: "SteelRun Insulated Flask",
    slug: "steelrun-insulated-flask",
    categorySlug: "botol-minum",
    description: "Botol stainless steel dengan lapisan insulasi untuk menjaga suhu minuman lebih lama.",
    price: 159000,
    compareAtPrice: 189000,
    stock: 36,
    soldCount: 58,
    imageUrl: image("photo-1523362628745-0c100150b504"),
    sizes: ["500 ml"],
    badge: "sale",
  },
  {
    name: "Runstore Performance Shorts",
    slug: "runstore-performance-shorts",
    categorySlug: "celana-lari",
    description: "Celana pendek lari harian dengan desain minimalis dan kain ringan yang cepat kering.",
    price: 175000,
    stock: 48,
    soldCount: 87,
    imageUrl: image("photo-1506629082955-511b1aa562c8"),
    sizes: ["S", "M", "L", "XL"],
  },
  {
    name: "Active Recovery Towel",
    slug: "active-recovery-towel",
    categorySlug: "aksesoris",
    description: "Handuk olahraga microfiber yang menyerap keringat dengan cepat dan mudah dibawa.",
    price: 69000,
    stock: 74,
    soldCount: 64,
    imageUrl: image("photo-1600965962361-9035dbfd1c50"),
    sizes: ["Free Size"],
  },
  {
    name: "Run Vision Sports Sunglasses",
    slug: "run-vision-sports-sunglasses",
    categorySlug: "aksesoris",
    description: "Kacamata olahraga ringan dengan lensa UV protection dan bingkai anti-slip.",
    price: 199000,
    stock: 29,
    soldCount: 51,
    imageUrl: image("photo-1511499767150-a48a237f0083"),
    sizes: ["Free Size"],
    badge: "new",
  },
  {
    name: "Pace GPS Running Watch",
    slug: "pace-gps-running-watch",
    categorySlug: "aksesoris",
    description:
      "Jam tangan GPS untuk memantau pace, jarak, dan detak jantung selama latihan lari.",
    price: 1299000,
    compareAtPrice: 1499000,
    stock: 12,
    soldCount: 34,
    imageUrl: image("photo-1524805444758-089113d48a6d"),
    sizes: ["Free Size"],
    badge: "sale",
    isFeatured: true,
  },
];

async function seed() {
  const categoryIds = new Map<string, number>();

  for (const category of categories) {
    const existing = await db.query.categoriesTable.findFirst({
      where: eq(categoriesTable.slug, category.slug),
    });

    if (existing) {
      await db
        .update(categoriesTable)
        .set({
          name: category.name,
          description: category.description,
          imageUrl: category.imageUrl,
          isActive: true,
        })
        .where(eq(categoriesTable.id, existing.id));
      categoryIds.set(category.slug, existing.id);
    } else {
      const [inserted] = await db.insert(categoriesTable).values(category).$returningId();
      categoryIds.set(category.slug, inserted.id);
    }
  }

  for (const product of products) {
    const values = {
      categoryId: categoryIds.get(product.categorySlug)!,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      compareAtPrice: product.compareAtPrice ?? null,
      stock: product.stock,
      soldCount: product.soldCount,
      imageUrl: product.imageUrl,
      gallery: product.gallery ? JSON.stringify(product.gallery) : null,
      sizes: product.sizes ? JSON.stringify(product.sizes) : null,
      badge: product.badge ?? null,
      isActive: true,
      isFeatured: product.isFeatured ?? false,
    };

    const existing = await db.query.productsTable.findFirst({
      where: eq(productsTable.slug, product.slug),
    });

    if (existing) {
      await db.update(productsTable).set(values).where(eq(productsTable.id, existing.id));
    } else {
      await db.insert(productsTable).values(values);
    }
  }

  const adminEmail =
    process.env.SEED_ADMIN_EMAIL || process.env.ADMIN_EMAIL || "admin@runstore.local";
  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || "Admin12345";
  const adminUsername = process.env.ADMIN_USERNAME || "runstore-admin";
  const existingAdmin = await db.query.usersTable.findFirst({
    where: eq(usersTable.email, adminEmail),
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    await db.insert(usersTable).values({
      username: adminUsername,
      email: adminEmail,
      password: hashedPassword,
      fullName: "Runstore Admin",
      role: "admin",
    });
} else {
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  await db
    .update(usersTable)
    .set({
      role: "admin",
      password: hashedPassword,
    })
    .where(eq(usersTable.id, existingAdmin.id));
}
  const adminUser =
    (await db.query.usersTable.findFirst({ where: eq(usersTable.email, adminEmail) })) ??
    (await db.query.usersTable.findFirst({ where: eq(usersTable.role, "admin") }));

  if (adminUser) {
    const seedPosts = [
      {
        userId: adminUser.id,
        title: "Tips Memilih Sepatu Lari yang Tepat",
        slug: "tips-memilih-sepatu-lari-yang-tepat",
        content:
          "Pilih sepatu lari berdasarkan jenis latihan, bentuk kaki, dan jarak tempuh. Pastikan ada bantalan yang cukup dan ukuran tidak terlalu sempit agar nyaman saat berlari.",
        imageUrl: image("photo-1542291026-7eec264c27ff"),
        status: "published" as const,
      },
      {
        userId: adminUser.id,
        title: "Panduan Pemanasan Sebelum Lari Pagi",
        slug: "panduan-pemanasan-sebelum-lari-pagi",
        content:
          "Luangkan 5-10 menit untuk pemanasan dinamis seperti leg swing, high knees, dan ankle rotation. Pemanasan membantu mengurangi risiko cedera dan membuat tubuh siap bergerak.",
        imageUrl: image("photo-1571019613454-1cb2f99b2d8b"),
        status: "published" as const,
      },
      {
        userId: adminUser.id,
        title: "Cara Merawat Jersey Agar Tetap Awet",
        slug: "cara-merawat-jersey-agar-tetap-awet",
        content:
          "Cuci jersey dengan air dingin, hindari pemutih, dan jangan disetrika langsung pada sablon. Jemur di tempat teduh agar bahan tetap elastis dan warna tidak cepat pudar.",
        imageUrl: image("photo-1521572163474-6864f9cf17ab"),
        status: "published" as const,
      },
    ];

    for (const post of seedPosts) {
      const existing = await db.query.postsTable.findFirst({
        where: eq(postsTable.slug, post.slug),
      });
      if (existing) {
        await db
          .update(postsTable)
          .set({
            userId: post.userId,
            title: post.title,
            content: post.content,
            imageUrl: post.imageUrl,
            status: post.status,
          })
          .where(eq(postsTable.id, existing.id));
      } else {
        await db.insert(postsTable).values(post);
      }
    }
  }

  console.log(`Seeded ${categories.length} categories and ${products.length} products.`);
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
