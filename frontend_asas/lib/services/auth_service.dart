import '../models/user.dart';
import '../utils/json_parse.dart';
import 'api_client.dart';

class AuthResult {
  final User user;
  final String token;

  const AuthResult({required this.user, required this.token});
}

class AuthService {
  final ApiClient _api = ApiClient.instance;

  Future<AuthResult> login({required String email, required String password}) async {
    final dynamic data = await _api.post(
      '/auth/login',
      body: <String, dynamic>{'email': email, 'password': password},
      triggerAuthRedirect: false,
    );
    return _toAuthResult(data);
  }

  Future<AuthResult> register({
    required String username,
    required String email,
    required String password,
  }) async {
    final dynamic data = await _api.post(
      '/auth/register',
      body: <String, dynamic>{
        'username': username,
        'email': email,
        'password': password,
      },
      triggerAuthRedirect: false,
    );
    return _toAuthResult(data);
  }

  Future<void> logout() async {
    await _api.post('/auth/logout');
  }

  Future<User> getProfile() async {
    final dynamic data = await _api.get('/auth/profile');
    return User.fromJson(asMap(data));
  }

  Future<User> updateProfile({
    String? fullName,
    String? phone,
    String? address,
  }) async {
    final Map<String, dynamic> payload = <String, dynamic>{};
    if (fullName != null) payload['fullName'] = fullName;
    if (phone != null) payload['phone'] = phone;
    if (address != null) payload['address'] = address;

    final dynamic data = await _api.put('/auth/profile', body: payload);
    return User.fromJson(asMap(data));
  }

  Future<void> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    await _api.put(
      '/auth/password',
      body: <String, dynamic>{
        'currentPassword': currentPassword,
        'newPassword': newPassword,
      },
    );
  }

  AuthResult _toAuthResult(dynamic data) {
    final Map<String, dynamic> map = asMap(data);
    return AuthResult(
      user: User.fromJson(asMap(map['user'])),
      token: asString(map['token']),
    );
  }
}
