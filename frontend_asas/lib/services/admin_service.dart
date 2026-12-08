import '../models/category.dart';
import '../models/order.dart';
import '../models/product.dart';
import '../utils/json_parse.dart';
import 'api_client.dart';

class AdminStats {
  final int totalOrders;
  final int revenue;
  final int totalProducts;
  final int lowStock;
  final int totalUsers;

  const AdminStats({
    this.totalOrders = 0,
    this.revenue = 0,
    this.totalProducts = 0,
    this.lowStock = 0,
    this.totalUsers = 0,
  });

  factory AdminStats.fromJson(Map<String, dynamic> json) {
    return AdminStats(
      totalOrders: asInt(json['totalOrders']),
      revenue: asInt(json['revenue']),
      totalProducts: asInt(json['totalProducts']),
      lowStock: asInt(json['lowStock']),
      totalUsers: asInt(json['totalUsers']),
    );
  }
}

class LowStockItem {
  final int id;
  final String name;
  final int stock;
  final String imageUrl;

  const LowStockItem({
    required this.id,
    required this.name,
    required this.stock,
    required this.imageUrl,
  });

  factory LowStockItem.fromJson(Map<String, dynamic> json) {
    return LowStockItem(
      id: asInt(json['id']),
      name: asString(json['name']),
      stock: asInt(json['stock']),
      imageUrl: asString(json['imageUrl']),
    );
  }
}

class AdminService {
  final ApiClient _api = ApiClient.instance;

  Future<AdminStats> fetchStats() async {
    final dynamic data = await _api.get('/admin/stats');
    return AdminStats.fromJson(asMap(data));
  }

  Future<List<LowStockItem>> fetchLowStock() async {
    final dynamic data = await _api.get('/admin/low-stock');
    if (data is List) {
      return data
          .whereType<Map>()
          .map((item) => LowStockItem.fromJson(Map<String, dynamic>.from(item)))
          .toList();
    }
    return <LowStockItem>[];
  }

  Future<List<Order>> fetchOrders() async {
    final dynamic data = await _api.get('/admin/orders');
    if (data is List) {
      return data
          .whereType<Map>()
          .map((item) => Order.fromJson(Map<String, dynamic>.from(item)))
          .toList();
    }
    return <Order>[];
  }

  Future<Order> updateOrderStatus({required int orderId, required String status}) async {
    final dynamic data = await _api.patch(
      '/admin/orders/$orderId/status',
      body: <String, dynamic>{'status': status},
    );
    return Order.fromJson(asMap(data));
  }

  Future<ProductPage> fetchProducts({
    String? search,
    String? category,
    int page = 1,
    int limit = 50,
  }) async {
    final dynamic data = await _api.get(
      '/products',
      query: <String, dynamic>{
        'search': search,
        'category': category,
        'includeInactive': 'true',
        'sort': 'newest',
        'page': page,
        'limit': limit,
      },
    );
    return ProductPage.fromJson(asMap(data));
  }

  Future<Product> fetchProductById(int id) async {
    final dynamic data = await _api.get('/products/admin/$id');
    return Product.fromJson(asMap(data));
  }

  Future<Product> createProduct(Map<String, dynamic> payload) async {
    final dynamic data = await _api.post('/products', body: payload);
    return Product.fromJson(asMap(data));
  }

  Future<Product> updateProduct(int id, Map<String, dynamic> payload) async {
    final dynamic data = await _api.put('/products/$id', body: payload);
    return Product.fromJson(asMap(data));
  }

  Future<Product> updateStock({required int id, required int stock}) async {
    final dynamic data = await _api.patch(
      '/products/$id/stock',
      body: <String, dynamic>{'stock': stock},
    );
    return Product.fromJson(asMap(data));
  }

  Future<Product> deleteProduct(int id) async {
    final dynamic data = await _api.delete('/products/$id');
    return Product.fromJson(asMap(data));
  }

  Future<List<Category>> fetchCategories({bool includeInactive = true}) async {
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

  Future<Category> createCategory(Map<String, dynamic> payload) async {
    final dynamic data = await _api.post('/categories', body: payload);
    return Category.fromJson(asMap(data));
  }

  Future<Category> updateCategory(int id, Map<String, dynamic> payload) async {
    final dynamic data = await _api.put('/categories/$id', body: payload);
    return Category.fromJson(asMap(data));
  }

  Future<Category> deleteCategory(int id) async {
    final dynamic data = await _api.delete('/categories/$id');
    return Category.fromJson(asMap(data));
  }
}
