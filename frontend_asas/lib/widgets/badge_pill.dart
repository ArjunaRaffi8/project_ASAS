import 'package:flutter/material.dart';

import '../app_theme.dart';

enum BadgeTone { primary, accent, neutral }

class BadgePill extends StatelessWidget {
  final String label;
  final BadgeTone tone;

  const BadgePill({
    super.key,
    required this.label,
    this.tone = BadgeTone.primary,
  });

  Color get _background {
    switch (tone) {
      case BadgeTone.primary:
        return AppColors.primarySoft;
      case BadgeTone.accent:
        return AppColors.accentSoft;
      case BadgeTone.neutral:
        return AppColors.neutralSoft;
    }
  }

  Color get _foreground {
    switch (tone) {
      case BadgeTone.primary:
        return AppColors.primary;
      case BadgeTone.accent:
        return AppColors.accent;
      case BadgeTone.neutral:
        return AppColors.textSecondary;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: _background,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: _foreground,
          letterSpacing: 0.2,
        ),
      ),
    );
  }
}
