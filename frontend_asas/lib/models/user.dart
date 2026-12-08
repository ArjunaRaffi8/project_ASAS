import '../utils/json_parse.dart';

class User {
  final int id;
  final String username;
  final String email;
  final String? fullName;
  final String? phone;
  final String? address;
  final String role;
  final DateTime? createdAt;

  const User({
    required this.id,
    required this.username,
    required this.email,
    this.fullName,
    this.phone,
    this.address,
    this.role = 'user',
    this.createdAt,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: asInt(json['id']),
      username: asString(json['username']),
      email: asString(json['email']),
      fullName: asStringOrNull(json['fullName']),
      phone: asStringOrNull(json['phone']),
      address: asStringOrNull(json['address']),
      role: asString(json['role'], 'user'),
      createdAt: asDateOrNull(json['createdAt']),
    );
  }

  bool get isAdmin => role == 'admin';

  String get displayName {
    final String? name = fullName?.trim();
    if (name != null && name.isNotEmpty) return name;
    return username;
  }

  Map<String, dynamic> toJson() {
    return <String, dynamic>{
      'id': id,
      'username': username,
      'email': email,
      'fullName': fullName,
      'phone': phone,
      'address': address,
      'role': role,
      'createdAt': createdAt?.toIso8601String(),
    };
  }

  User copyWith({String? fullName, String? phone, String? address}) {
    return User(
      id: id,
      username: username,
      email: email,
      fullName: fullName ?? this.fullName,
      phone: phone ?? this.phone,
      address: address ?? this.address,
      role: role,
      createdAt: createdAt,
    );
  }
}
