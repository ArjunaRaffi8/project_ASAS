import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/user.dart';
import '../services/api_client.dart';
import '../services/auth_service.dart';

class AuthProvider extends ChangeNotifier {
  static const String _tokenKey = 'auth_token';
  static const String _userKey = 'auth_user';

  final AuthService _service = AuthService();

  User? _user;
  String? _token;
  bool _booting = true;

  User? get user => _user;
  String? get token => _token;
  bool get isLoggedIn => _token != null && _token!.isNotEmpty;
  bool get isAdmin => _user?.isAdmin ?? false;
  bool get booting => _booting;

  Future<void> bootstrap() async {
    final SharedPreferences prefs = await SharedPreferences.getInstance();
    final String? storedToken = prefs.getString(_tokenKey);
    final String? storedUser = prefs.getString(_userKey);

    if (storedUser != null && storedUser.isNotEmpty) {
      try {
        _user = User.fromJson(Map<String, dynamic>.from(jsonDecode(storedUser) as Map));
      } catch (_) {
        _user = null;
      }
    }

    if (storedToken != null && storedToken.isNotEmpty) {
      _token = storedToken;
      ApiClient.instance.setToken(storedToken);
    } else {
      _token = null;
      ApiClient.instance.setToken(null);
    }

    _booting = false;
    notifyListeners();
  }

  Future<String?> login({required String email, required String password}) async {
    try {
      final AuthResult result = await _service.login(email: email.trim(), password: password);
      await _apply(result);
      return null;
    } on ApiException catch (error) {
      return error.message;
    } catch (_) {
      return 'Gagal masuk. Silakan coba lagi.';
    }
  }

  Future<String?> register({
    required String username,
    required String email,
    required String password,
  }) async {
    try {
      final AuthResult result = await _service.register(
        username: username.trim(),
        email: email.trim(),
        password: password,
      );
      await _apply(result);
      return null;
    } on ApiException catch (error) {
      return error.message;
    } catch (_) {
      return 'Gagal mendaftar. Silakan coba lagi.';
    }
  }

  Future<void> refreshProfile() async {
    if (!isLoggedIn) return;
    try {
      final User fresh = await _service.getProfile();
      _user = fresh;
      await _persistUser();
      notifyListeners();
    } on ApiException catch (error) {
      if (error.isUnauthorized) {
        await handleUnauthorized();
      }
    }
  }

  Future<String?> updateProfile({
    String? fullName,
    String? phone,
    String? address,
  }) async {
    try {
      final User updated = await _service.updateProfile(
        fullName: fullName,
        phone: phone,
        address: address,
      );
      _user = updated;
      await _persistUser();
      notifyListeners();
      return null;
    } on ApiException catch (error) {
      return error.message;
    }
  }

  Future<String?> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    try {
      await _service.changePassword(
        currentPassword: currentPassword,
        newPassword: newPassword,
      );
      return null;
    } on ApiException catch (error) {
      return error.message;
    }
  }

  Future<void> logout() async {
    try {
      await _service.logout();
    } catch (_) {
      // Token lokal tetap dibersihkan walau permintaan gagal.
    }
    await handleUnauthorized();
  }

  Future<void> handleUnauthorized() async {
    _user = null;
    _token = null;
    ApiClient.instance.setToken(null);

    final SharedPreferences prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
    await prefs.remove(_userKey);

    notifyListeners();
  }

  Future<void> _apply(AuthResult result) async {
    _user = result.user;
    _token = result.token;
    ApiClient.instance.setToken(result.token);

    final SharedPreferences prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, result.token);
    await _persistUser();

    notifyListeners();
  }

  Future<void> _persistUser() async {
    if (_user == null) return;
    final SharedPreferences prefs = await SharedPreferences.getInstance();
    await prefs.setString(_userKey, jsonEncode(_user!.toJson()));
  }
}
