import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import 'config.dart';

class ApiClient {
  static const _tokenKey = 'southside_token';

  Future<String?> getToken() async {
    final p = await SharedPreferences.getInstance();
    return p.getString(_tokenKey);
  }

  Future<void> setToken(String? value) async {
    final p = await SharedPreferences.getInstance();
    if (value == null) {
      await p.remove(_tokenKey);
    } else {
      await p.setString(_tokenKey, value);
    }
  }

  Future<Map<String, dynamic>> login(String email, String password) async {
    final res = await http.post(
      Uri.parse('$apiBaseUrl/api/v1/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) {
      throw Exception(body['error'] ?? 'Login failed');
    }
    final token = body['accessToken'] as String;
    await setToken(token);
    return body['user'] as Map<String, dynamic>;
  }

  Future<http.Response> authed(String method, Uri uri, {Object? body}) async {
    final token = await getToken();
    final headers = {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
    switch (method.toUpperCase()) {
      case 'GET':
        return http.get(uri, headers: headers);
      case 'POST':
        return http.post(uri, headers: headers, body: jsonEncode(body ?? {}));
      default:
        throw UnsupportedError(method);
    }
  }

  Future<void> clock({
    required String eventType,
    required double lat,
    required double lng,
    double? accuracy,
  }) async {
    final res = await authed(
      'POST',
      Uri.parse('$apiBaseUrl/api/v1/attendance/clock'),
      body: {
        'eventType': eventType,
        'latitude': lat,
        'longitude': lng,
        if (accuracy != null) 'accuracyMeters': accuracy,
      },
    );
    if (res.statusCode >= 400) {
      final m = jsonDecode(res.body);
      throw Exception(m is Map ? m['error'] : res.body);
    }
  }
}

/// Shared instance for the app shell.
final api = ApiClient();
