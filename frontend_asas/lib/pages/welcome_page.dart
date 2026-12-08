import 'package:flutter/material.dart';

import '../app_theme.dart';
import '../widgets/app_button.dart';
import '../widgets/brand_logo.dart';
import 'auth/auth_page.dart';

class WelcomePage extends StatelessWidget {
  const WelcomePage({super.key});

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 24, 24, 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              const Spacer(),
              const Center(child: BrandLogo(large: true)),
              const SizedBox(height: 40),
              Text(
                'Perlengkapan lari yang dipilih untuk menemani setiap kilometer.',
                textAlign: TextAlign.center,
                style: textTheme.bodyLarge?.copyWith(
                  color: AppColors.textSecondary,
                  height: 1.6,
                ),
              ),
              const SizedBox(height: 48),
              const Spacer(),
              AppButton(
                label: 'Masuk',
                onPressed: () => _openAuth(context, AuthMode.login),
              ),
              const SizedBox(height: 12),
              AppButton(
                label: 'Daftar',
                variant: AppButtonVariant.outline,
                onPressed: () => _openAuth(context, AuthMode.register),
              ),
              const SizedBox(height: 16),
              Text(
                'Sepatu, jam GPS, pakaian, dan nutrisi lari dalam satu tempat.',
                textAlign: TextAlign.center,
                style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _openAuth(BuildContext context, AuthMode mode) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (BuildContext context) => AuthPage(initialMode: mode)),
    );
  }
}
