import '../models/cart_item.dart';
import '../models/category.dart';
import '../models/order.dart';
import '../models/payment.dart';
import '../models/product.dart';
import '../utils/json_parse.dart';
import 'api_client.dart';

class StoreService {
  final ApiClient _api = ApiClient.instance;

  Future<List<Category>> fetchCategories({bool includeInactive = false}) async {
    final dynamic data = await _api.get(
      '/categories',
      query: <String, dynamic>{'includeInactive': includeInactive ? 'true' : 'false'},
    );
    if (data is List) {
      return data
          .whereType<Map>()
          .map((item) => Category.fromJson(Map<String, dynamic>.from(item)))
          .toList();
    }
    return <Category>[];
  }

  Future<ProductPage> fetchProducts({
    String? search,
    String? category,
    int? minPrice,
    int? maxPrice,
    String sort = 'newest',
    String? badge,
    bool? featured,
    bool includeInactive = false,
    int page = 1,
    int limit = 12,
  }) async {
    final dynamic data = await _api.get(
      '/products',
      query: <String, dynamic>{
        'search': search,
        'category': category,
        'minPrice': minPrice,
        'maxPrice': maxPrice,
        'sort': sort,
        'badge': badge,
        'featured': featured == null ? null : (featured ? 'true' : 'false'),
        'includeInactive': includeInactive ? 'true' : 'false',
        'page': page,
        'limit': limit,
      },
    );
    return ProductPage.fromJson(asMap(data));
  }

  Future<Product> fetchProductBySlug(String slug) async {
    final dynamic data = await _api.get('/products/$slug');
    return Product.fromJson(asMap(data));
  }

  Future<CartView> fetchCart() async {
    final dynamic data = await _api.get('/cart');
    return CartView.fromJson(asMap(data));
  }

  Future<CartView> addToCart({
    required int productId,
    required int quantity,
    required String size,
  }) async {
    final dynamic data = await _api.post(
      '/cart',
      body: <String, dynamic>{
        'productId': productId,
        'quantity': quantity,
        'size': size,
      },
    );
    return CartView.fromJson(asMap(data));
  }

  Future<CartView> updateCartQuantity({required int itemId, required int quantity}) async {
    final dynamic data = await _api.put(
      '/cart/$itemId',
      body: <String, dynamic>{'quantity': quantity},
    );
    return CartView.fromJson(asMap(data));
  }

  Future<CartView> setCartSelected({required int itemId, required bool selected}) async {
    final dynamic data = await _api.patch(
      '/cart/$itemId/select',
      body: <String, dynamic>{'selected': selected},
    );
    return CartView.fromJson(asMap(data));
  }

  Future<CartView> removeCartItem(int itemId) async {
    final dynamic data = await _api.delete('/cart/$itemId');
    return CartView.fromJson(asMap(data));
  }

  Future<CartView> clearCart() async {
    final dynamic data = await _api.delete('/cart');
    return CartView.fromJson(asMap(data));
  }

  Future<Order> checkout({
    required String recipientName,
    required String phone,
    required String addressLine,
    required String city,
    required String province,
    required String postalCode,
    String? note,
    String paymentMethod = 'qris',
  }) async {
    final dynamic data = await _api.post(
      '/orders/checkout',
      body: <String, dynamic>{
        'recipientName': recipientName,
        'phone': phone,
        'addressLine': addressLine,
        'city': city,
        'province': province,
        'postalCode': postalCode,
        if (note != null && note.isNotEmpty) 'note': note,
        'paymentMethod': paymentMethod,
      },
    );
    return Order.fromJson(asMap(data));
  }

  Future<List<Order>> fetchOrders() async {
    final dynamic data = await _api.get('/orders');
    if (data is List) {
      return data
          .whereType<Map>()
          .map((item) => Order.fromJson(Map<String, dynamic>.from(item)))
          .toList();
    }
    return <Order>[];
  }

  Future<Order> fetchOrderDetail(int orderId) async {
    final dynamic data = await _api.get('/orders/$orderId');
    return Order.fromJson(asMap(data));
  }

  Future<Order> cancelOrder(int orderId) async {
    final dynamic data = await _api.post('/orders/$orderId/cancel');
    return Order.fromJson(asMap(data));
  }

  Future<Payment?> fetchPayment(String orderNumber) async {
    final dynamic data = await _api.get('/payments/order/$orderNumber');
    final Map<String, dynamic> map = asMap(data);
    if (map['payment'] == null) return null;
    return Payment.fromJson(asMap(map['payment']));
  }
}
