import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../app_theme.dart';
import '../providers/auth_provider.dart';
import '../providers/cart_provider.dart';
import '../widgets/brand_logo.dart';
import 'main_shell.dart';
import 'welcome_page.dart';

class SplashPage extends StatefulWidget {
  const SplashPage({super.key});

  @override
  State<SplashPage> createState() => _SplashPageState();
}

class _SplashPageState extends State<SplashPage> with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 700),
  );
  late final Animation<double> _fade = CurvedAnimation(
    parent: _controller,
    curve: Curves.easeOut,
  );

  @override
  void initState() {
    super.initState();
    _controller.forward();
    _boot();
  }

  Future<void> _boot() async {
    final AuthProvider auth = context.read<AuthProvider>();
    final CartProvider cart = context.read<CartProvider>();

    await Future.wait<void>(<Future<void>>[
      auth.bootstrap(),
      Future<void>.delayed(const Duration(milliseconds: 1000)),
    ]);

    if (!mounted) return;

    final bool loggedIn = auth.isLoggedIn;
    if (loggedIn) {
      cart.load(silent: true);
    }

    final Widget target = loggedIn ? const MainShell() : const WelcomePage();
    Navigator.of(context).pushReplacement(
      PageRouteBuilder<void>(
        transitionDuration: const Duration(milliseconds: 300),
        pageBuilder: (BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation) =>
            target,
        transitionsBuilder: (BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation, Widget child) {
          return FadeTransition(opacity: animation, child: child);
        },
      ),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: Center(
        child: FadeTransition(
          opacity: _fade,
          child: const BrandLogo(large: true),
        ),
      ),
    );
  }
}
