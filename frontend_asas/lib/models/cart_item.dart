import '../utils/json_parse.dart';

class CartItem {
  final int id;
  final int productId;
  final String name;
  final String slug;
  final String imageUrl;
  final int price;
  final String size;
  final int quantity;
  final bool selected;
  final bool available;
  final int stock;
  final int lineTotal;

  const CartItem({
    required this.id,
    required this.productId,
    required this.name,
    required this.slug,
    required this.imageUrl,
    required this.price,
    required this.size,
    required this.quantity,
    required this.selected,
    required this.available,
    required this.stock,
    required this.lineTotal,
  });

  factory CartItem.fromJson(Map<String, dynamic> json) {
    return CartItem(
      id: asInt(json['id']),
      productId: asInt(json['productId']),
      name: asString(json['name']),
      slug: asString(json['slug']),
      imageUrl: asString(json['imageUrl']),
      price: asInt(json['price']),
      size: asString(json['size']),
      quantity: asInt(json['quantity'], 1),
      selected: asBool(json['selected']),
      available: asBool(json['available'], true),
      stock: asInt(json['stock']),
      lineTotal: asInt(json['lineTotal']),
    );
  }

  bool get canIncrement => quantity < stock;
}

class CartSummary {
  final int itemCount;
  final int totalQuantity;
  final int selectedQuantity;
  final int subtotal;
  final int shipping;
  final int total;
  final int freeShippingRemaining;

  const CartSummary({
    this.itemCount = 0,
    this.totalQuantity = 0,
    this.selectedQuantity = 0,
    this.subtotal = 0,
    this.shipping = 0,
    this.total = 0,
    this.freeShippingRemaining = 0,
  });

  factory CartSummary.fromJson(Map<String, dynamic> json) {
    return CartSummary(
      itemCount: asInt(json['itemCount']),
      totalQuantity: asInt(json['totalQuantity']),
      selectedQuantity: asInt(json['selectedQuantity']),
      subtotal: asInt(json['subtotal']),
      shipping: asInt(json['shipping']),
      total: asInt(json['total']),
      freeShippingRemaining: asInt(json['freeShippingRemaining']),
    );
  }
}

class CartView {
  final List<CartItem> items;
  final CartSummary summary;

  const CartView({
    this.items = const <CartItem>[],
    this.summary = const CartSummary(),
  });

  factory CartView.fromJson(Map<String, dynamic> json) {
    final Map<String, dynamic> summary = asMap(json['summary']);
    return CartView(
      items: asMapList(json['items']).map(CartItem.fromJson).toList(),
      summary: summary.isEmpty ? const CartSummary() : CartSummary.fromJson(summary),
    );
  }

  bool get isEmpty => items.isEmpty;

  List<CartItem> get selectedItems =>
      items.where((CartItem item) => item.selected && item.available).toList();
}
