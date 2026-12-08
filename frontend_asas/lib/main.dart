import 'package:flutter/material.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:provider/provider.dart';

import 'app_theme.dart';
import 'pages/auth/auth_page.dart';
import 'pages/splash_page.dart';
import 'providers/auth_provider.dart';
import 'providers/cart_provider.dart';
import 'services/api_client.dart';

final GlobalKey<NavigatorState> appNavigatorKey = GlobalKey<NavigatorState>();

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await dotenv.load(fileName: '.env');
  runApp(const RunstoreApp());
}

class RunstoreApp extends StatefulWidget {
  const RunstoreApp({super.key});

  @override
  State<RunstoreApp> createState() => _RunstoreAppState();
}

class _RunstoreAppState extends State<RunstoreApp> {
  late final AuthProvider _auth = AuthProvider();
  late final CartProvider _cart = CartProvider();

  @override
  void initState() {
    super.initState();
    ApiClient.instance.onUnauthorized = _handleUnauthorized;
  }

  void _handleUnauthorized() {
    _auth.handleUnauthorized();
    _cart.clearLocal();

    final NavigatorState? navigator = appNavigatorKey.currentState;
    if (navigator == null) return;

    navigator.pushAndRemoveUntil(
      MaterialPageRoute<void>(
        builder: (BuildContext context) => const AuthPage(initialMode: AuthMode.login),
      ),
      (Route<dynamic> route) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider<AuthProvider>.value(value: _auth),
        ChangeNotifierProvider<CartProvider>.value(value: _cart),
      ],
      child: MaterialApp(
        navigatorKey: appNavigatorKey,
        title: 'RUNSTORE',
        debugShowCheckedModeBanner: false,
        theme: buildAppTheme(),
        home: const SplashPage(),
      ),
    );
  }
}
