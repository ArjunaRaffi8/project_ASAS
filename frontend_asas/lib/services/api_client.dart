import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:http/http.dart' as http;

class ApiException implements Exception {
  final String message;
  final int? statusCode;

  const ApiException(this.message, {this.statusCode});

  bool get isUnauthorized => statusCode == 401;
  bool get isForbidden => statusCode == 403;
  bool get isNotFound => statusCode == 404;

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient._();

  static final ApiClient instance = ApiClient._();

  String? _token;
  int _redirectLock = 0;

  void Function()? onUnauthorized;

  void setToken(String? token) {
    _token = token;
  }

  bool get hasToken => _token != null && _token!.isNotEmpty;

  String get baseUrl {
    final String? configured = dotenv.env['API_BASE_URL'];
    if (configured == null || configured.trim().isEmpty) {
      throw const ApiException(
        'Konfigurasi API_BASE_URL belum diisi pada file .env.',
      );
    }
    String normalized = configured.trim();
    if (normalized.endsWith('/')) {
      normalized = normalized.substring(0, normalized.length - 1);
    }
    return normalized;
  }

  Map<String, String> _headers({bool withAuth = true}) {
    final Map<String, String> headers = <String, String>{
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    if (withAuth && hasToken) {
      headers['Authorization'] = 'Bearer $_token';
    }
    return headers;
  }

  Uri _buildUri(String path, Map<String, dynamic>? query) {
    final String root = baseUrl;
    final String normalizedPath = path.startsWith('/') ? path : '/$path';
    final Uri uri = Uri.parse('$root$normalizedPath');

    if (query == null || query.isEmpty) return uri;

    final Map<String, String> params = <String, String>{...uri.queryParameters};
    query.forEach((String key, dynamic value) {
      if (value != null) {
        final String text = value.toString();
        if (text.isNotEmpty) params[key] = text;
      }
    });

    return uri.replace(queryParameters: params);
  }

  Future<dynamic> get(
    String path, {
    Map<String, dynamic>? query,
    bool triggerAuthRedirect = true,
  }) {
    return _send('GET', path, query: query, triggerAuthRedirect: triggerAuthRedirect);
  }

  Future<dynamic> post(
    String path, {
    Object? body,
    bool triggerAuthRedirect = true,
  }) {
    return _send('POST', path, body: body, triggerAuthRedirect: triggerAuthRedirect);
  }

  Future<dynamic> put(
    String path, {
    Object? body,
    bool triggerAuthRedirect = true,
  }) {
    return _send('PUT', path, body: body, triggerAuthRedirect: triggerAuthRedirect);
  }

  Future<dynamic> patch(
    String path, {
    Object? body,
    bool triggerAuthRedirect = true,
  }) {
    return _send('PATCH', path, body: body, triggerAuthRedirect: triggerAuthRedirect);
  }

  Future<dynamic> delete(
    String path, {
    Object? body,
    bool triggerAuthRedirect = true,
  }) {
    return _send('DELETE', path, body: body, triggerAuthRedirect: triggerAuthRedirect);
  }

  Future<dynamic> _send(
    String method,
    String path, {
    Map<String, dynamic>? query,
    Object? body,
    bool triggerAuthRedirect = true,
  }) async {
    final Uri uri;
    try {
      uri = _buildUri(path, query);
    } on ApiException {
      rethrow;
    }

    final String? encodedBody = body == null ? null : jsonEncode(body);

    try {
      late http.Response response;
      switch (method) {
        case 'GET':
          response = await http
              .get(uri, headers: _headers())
              .timeout(const Duration(seconds: 25));
          break;
        case 'POST':
          response = await http
              .post(uri, headers: _headers(), body: encodedBody)
              .timeout(const Duration(seconds: 25));
          break;
        case 'PUT':
          response = await http
              .put(uri, headers: _headers(), body: encodedBody)
              .timeout(const Duration(seconds: 25));
          break;
        case 'PATCH':
          response = await http
              .patch(uri, headers: _headers(), body: encodedBody)
              .timeout(const Duration(seconds: 25));
          break;
        case 'DELETE':
          response = await http
              .delete(uri, headers: _headers(), body: encodedBody)
              .timeout(const Duration(seconds: 25));
          break;
        default:
          throw const ApiException('Metode permintaan tidak didukung.');
      }

      return _parse(response, triggerAuthRedirect: triggerAuthRedirect);
    } on SocketException {
      throw const ApiException(
        'Tidak dapat terhubung ke server. Periksa koneksi internet dan pastikan server berjalan.',
      );
    } on TimeoutException {
      throw const ApiException('Koneksi ke server terlalu lama. Silakan coba lagi.');
    } on http.ClientException {
      throw const ApiException('Gagal menghubungi server. Silakan coba lagi.');
    }
  }

  dynamic _parse(http.Response response, {required bool triggerAuthRedirect}) {
    final int status = response.statusCode;
    dynamic decoded;

    if (response.body.isNotEmpty) {
      try {
        decoded = jsonDecode(response.body);
      } catch (_) {
        decoded = null;
      }
    }

    final Map<String, dynamic> payload = decoded is Map ? Map<String, dynamic>.from(decoded) : <String, dynamic>{};
    final bool success = status >= 200 && status < 300 && payload['success'] != false;

    if (success) {
      if (payload.isEmpty) return null;
      return payload['data'];
    }

    final String rawMessage = payload['message']?.toString() ?? '';
    final String message = _friendlyMessage(status, rawMessage);

    if (status == 401 && triggerAuthRedirect) {
      _redirectLock++;
      if (_redirectLock == 1) {
        onUnauthorized?.call();
        Future<void>.delayed(const Duration(seconds: 2), () {
          _redirectLock = 0;
        });
      }
    }

    throw ApiException(message, statusCode: status);
  }

  String _friendlyMessage(int status, String rawMessage) {
    switch (status) {
      case 400:
        if (rawMessage.isEmpty || rawMessage.toLowerCase() == 'validation failed') {
          return 'Data yang dikirim belum lengkap atau tidak valid.';
        }
        return rawMessage;
      case 401:
        return rawMessage.isNotEmpty ? rawMessage : 'Sesi Anda berakhir. Silakan masuk kembali.';
      case 403:
        return 'Anda tidak punya akses.';
      case 404:
        return rawMessage.isNotEmpty ? rawMessage : 'Data tidak ditemukan.';
      case 409:
        return rawMessage.isNotEmpty ? rawMessage : 'Data sudah digunakan.';
      case 500:
        return 'Terjadi kesalahan pada server. Silakan coba beberapa saat lagi.';
      default:
        return rawMessage.isNotEmpty ? rawMessage : 'Terjadi kesalahan. Silakan coba lagi.';
    }
  }
}
