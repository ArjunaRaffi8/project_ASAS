import '../utils/json_parse.dart';

class Category {
  final int id;
  final String name;
  final String slug;
  final String? description;
  final String? imageUrl;
  final bool isActive;
  final int productCount;

  const Category({
    required this.id,
    required this.name,
    required this.slug,
    this.description,
    this.imageUrl,
    this.isActive = true,
    this.productCount = 0,
  });

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: asInt(json['id']),
      name: asString(json['name']),
      slug: asString(json['slug']),
      description: asStringOrNull(json['description']),
      imageUrl: asStringOrNull(json['imageUrl']),
      isActive: asBool(json['isActive'], true),
      productCount: asInt(json['productCount']),
    );
  }
}
