import '../utils/json_parse.dart';
import 'payment.dart';

class OrderItem {
  final int id;
  final int orderId;
  final int productId;
  final String productName;
  final String productImage;
  final String size;
  final int quantity;
  final int unitPrice;
  final int subtotal;

  const OrderItem({
    required this.id,
    required this.orderId,
    required this.productId,
    required this.productName,
    required this.productImage,
    required this.size,
    required this.quantity,
    required this.unitPrice,
    required this.subtotal,
  });

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    return OrderItem(
      id: asInt(json['id']),
      orderId: asInt(json['orderId']),
      productId: asInt(json['productId']),
      productName: asString(json['productName']),
      productImage: asString(json['productImage']),
      size: asString(json['size']),
      quantity: asInt(json['quantity'], 1),
      unitPrice: asInt(json['unitPrice']),
      subtotal: asInt(json['subtotal']),
    );
  }
}

class Order {
  final int id;
  final String orderNumber;
  final int userId;
  final String recipientName;
  final String phone;
  final String addressLine;
  final String city;
  final String province;
  final String postalCode;
  final String? note;
  final int subtotal;
  final int shippingCost;
  final int discount;
  final int total;
  final String status;
  final String paymentStatus;
  final String paymentMethod;
  final DateTime? paidAt;
  final DateTime? expiresAt;
  final DateTime? createdAt;
  final List<OrderItem> items;
  final Payment? payment;

  const Order({
    required this.id,
    required this.orderNumber,
    required this.userId,
    required this.recipientName,
    required this.phone,
    required this.addressLine,
    required this.city,
    required this.province,
    required this.postalCode,
    this.note,
    this.subtotal = 0,
    this.shippingCost = 0,
    this.discount = 0,
    this.total = 0,
    this.status = 'pending',
    this.paymentStatus = 'pending',
    this.paymentMethod = 'qris',
    this.paidAt,
    this.expiresAt,
    this.createdAt,
    this.items = const <OrderItem>[],
    this.payment,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    final Map<String, dynamic>? paymentJson =
        json['payment'] == null ? null : asMap(json['payment']);
    return Order(
      id: asInt(json['id']),
      orderNumber: asString(json['orderNumber']),
      userId: asInt(json['userId']),
      recipientName: asString(json['recipientName']),
      phone: asString(json['phone']),
      addressLine: asString(json['addressLine']),
      city: asString(json['city']),
      province: asString(json['province']),
      postalCode: asString(json['postalCode']),
      note: asStringOrNull(json['note']),
      subtotal: asInt(json['subtotal']),
      shippingCost: asInt(json['shippingCost']),
      discount: asInt(json['discount']),
      total: asInt(json['total']),
      status: asString(json['status'], 'pending'),
      paymentStatus: asString(json['paymentStatus'], 'pending'),
      paymentMethod: asString(json['paymentMethod'], 'qris'),
      paidAt: asDateOrNull(json['paidAt']),
      expiresAt: asDateOrNull(json['expiresAt']),
      createdAt: asDateOrNull(json['createdAt']),
      items: asMapList(json['items']).map(OrderItem.fromJson).toList(),
      payment: paymentJson == null ? null : Payment.fromJson(paymentJson),
    );
  }

  int get totalQuantity => items.fold<int>(0, (int sum, OrderItem item) => sum + item.quantity);

  bool get canCancel => paymentStatus == 'pending' && status != 'cancelled';

  String get fullAddress => '$addressLine, $city, $province $postalCode';
}
