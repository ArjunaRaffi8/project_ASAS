import '../utils/formatters.dart';
import '../utils/json_parse.dart';
import 'category.dart';

class Product {
  final int id;
  final int categoryId;
  final String name;
  final String slug;
  final String description;
  final int price;
  final int? compareAtPrice;
  final int stock;
  final int soldCount;
  final String imageUrl;
  final List<String> gallery;
  final List<String> sizes;
  final String? badge;
  final bool isActive;
  final bool isFeatured;
  final DateTime? createdAt;
  final Category? category;

  const Product({
    required this.id,
    required this.categoryId,
    required this.name,
    required this.slug,
    required this.description,
    required this.price,
    this.compareAtPrice,
    required this.stock,
    this.soldCount = 0,
    this.imageUrl = '',
    this.gallery = const <String>[],
    this.sizes = const <String>[],
    this.badge,
    this.isActive = true,
    this.isFeatured = false,
    this.createdAt,
    this.category,
  });

  factory Product.fromJson(Map<String, dynamic> json) {
    final Map<String, dynamic>? categoryJson =
        json['category'] == null ? null : asMap(json['category']);
    return Product(
      id: asInt(json['id']),
      categoryId: asInt(json['categoryId']),
      name: asString(json['name']),
      slug: asString(json['slug']),
      description: asString(json['description']),
      price: asInt(json['price']),
      compareAtPrice: asIntOrNull(json['compareAtPrice']),
      stock: asInt(json['stock']),
      soldCount: asInt(json['soldCount']),
      imageUrl: asString(json['imageUrl']),
      gallery: asStringList(json['gallery']),
      sizes: asStringList(json['sizes']),
      badge: asStringOrNull(json['badge']),
      isActive: asBool(json['isActive'], true),
      isFeatured: asBool(json['isFeatured']),
      createdAt: asDateOrNull(json['createdAt']),
      category: categoryJson == null ? null : Category.fromJson(categoryJson),
    );
  }

  bool get hasDiscount => compareAtPrice != null && compareAtPrice! > price;

  int get discountPercent {
    if (!hasDiscount) return 0;
    return (((compareAtPrice! - price) / compareAtPrice!) * 100).round();
  }

  bool get isOutOfStock => stock <= 0;

  bool get isLowStock => stock > 0 && stock <= 5;

  String get badgeLabel => productBadgeLabel(badge);

  String get primaryImage {
    if (imageUrl.isNotEmpty) return imageUrl;
    if (gallery.isNotEmpty) return gallery.first;
    return '';
  }

  Product copyWith({
    int? categoryId,
    String? name,
    String? slug,
    String? description,
    int? price,
    int? compareAtPrice,
    int? stock,
    int? soldCount,
    String? imageUrl,
    List<String>? gallery,
    List<String>? sizes,
    String? badge,
    bool? isActive,
    bool? isFeatured,
    Category? category,
  }) {
    return Product(
      id: id,
      categoryId: categoryId ?? this.categoryId,
      name: name ?? this.name,
      slug: slug ?? this.slug,
      description: description ?? this.description,
      price: price ?? this.price,
      compareAtPrice: compareAtPrice ?? this.compareAtPrice,
      stock: stock ?? this.stock,
      soldCount: soldCount ?? this.soldCount,
      imageUrl: imageUrl ?? this.imageUrl,
      gallery: gallery ?? this.gallery,
      sizes: sizes ?? this.sizes,
      badge: badge ?? this.badge,
      isActive: isActive ?? this.isActive,
      isFeatured: isFeatured ?? this.isFeatured,
      createdAt: createdAt,
      category: category ?? this.category,
    );
  }
}

class ProductPage {
  final List<Product> items;
  final int total;
  final int page;
  final int limit;
  final int totalPages;

  const ProductPage({
    this.items = const <Product>[],
    this.total = 0,
    this.page = 1,
    this.limit = 12,
    this.totalPages = 0,
  });

  factory ProductPage.fromJson(Map<String, dynamic> json) {
    final Map<String, dynamic> meta = asMap(json['meta']);
    return ProductPage(
      items: asMapList(json['items']).map(Product.fromJson).toList(),
      total: asInt(meta['total']),
      page: asInt(meta['page'], 1),
      limit: asInt(meta['limit'], 12),
      totalPages: asInt(meta['totalPages']),
    );
  }

  bool get hasMore => page < totalPages;
}
