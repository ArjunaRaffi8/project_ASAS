import '../utils/json_parse.dart';

class Payment {
  final int id;
  final int orderId;
  final String provider;
  final String method;
  final String? transactionId;
  final String? qrCode;
  final String? qrImageUrl;
  final String status;
  final int amount;
  final DateTime? paidAt;
  final DateTime? expiresAt;
  final DateTime? createdAt;

  const Payment({
    required this.id,
    required this.orderId,
    this.provider = 'midtrans',
    this.method = 'qris',
    this.transactionId,
    this.qrCode,
    this.qrImageUrl,
    this.status = 'pending',
    this.amount = 0,
    this.paidAt,
    this.expiresAt,
    this.createdAt,
  });

  factory Payment.fromJson(Map<String, dynamic> json) {
    return Payment(
      id: asInt(json['id']),
      orderId: asInt(json['orderId']),
      provider: asString(json['provider'], 'midtrans'),
      method: asString(json['method'], 'qris'),
      transactionId: asStringOrNull(json['transactionId']),
      qrCode: asStringOrNull(json['qrCode']),
      qrImageUrl: asStringOrNull(json['qrImageUrl']),
      status: asString(json['status'], 'pending'),
      amount: asInt(json['amount']),
      paidAt: asDateOrNull(json['paidAt']),
      expiresAt: asDateOrNull(json['expiresAt']),
      createdAt: asDateOrNull(json['createdAt']),
    );
  }

  bool get isPaid => status == 'success';
}
