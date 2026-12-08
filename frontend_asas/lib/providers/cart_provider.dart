import 'package:flutter/foundation.dart';

import '../models/cart_item.dart';
import '../services/api_client.dart';
import '../services/store_service.dart';

class CartProvider extends ChangeNotifier {
  final StoreService _service = StoreService();

  CartView? _cart;
  bool _loading = false;
  String? _error;

  CartView? get cart => _cart;
  bool get loading => _loading;
  String? get error => _error;
  int get badgeCount => _cart?.summary.totalQuantity ?? 0;
  int get selectedCount => _cart?.summary.selectedQuantity ?? 0;
  List<CartItem> get items => _cart?.items ?? const <CartItem>[];

  Future<void> load({bool silent = false}) async {
    if (!ApiClient.instance.hasToken) {
      _cart = null;
      notifyListeners();
      return;
    }

    if (!silent) {
      _loading = true;
      _error = null;
      notifyListeners();
    }

    try {
      _cart = await _service.fetchCart();
      _error = null;
    } on ApiException catch (error) {
      _error = error.message;
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  Future<String?> add({
    required int productId,
    required int quantity,
    required String size,
  }) async {
    return _mutate(() => _service.addToCart(
          productId: productId,
          quantity: quantity,
          size: size,
        ));
  }

  Future<String?> updateQuantity({required int itemId, required int quantity}) async {
    return _mutate(() => _service.updateCartQuantity(itemId: itemId, quantity: quantity));
  }

  Future<String?> setSelected({required int itemId, required bool selected}) async {
    return _mutate(() => _service.setCartSelected(itemId: itemId, selected: selected));
  }

  Future<String?> remove(int itemId) async {
    return _mutate(() => _service.removeCartItem(itemId));
  }

  Future<String?> clear() async {
    return _mutate(() => _service.clearCart());
  }

  void clearLocal() {
    _cart = null;
    _error = null;
    notifyListeners();
  }

  Future<String?> _mutate(Future<CartView> Function() action) async {
    try {
      _cart = await action();
      _error = null;
      notifyListeners();
      return null;
    } on ApiException catch (error) {
      return error.message;
    }
  }
}
