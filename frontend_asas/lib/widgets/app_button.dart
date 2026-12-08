import 'package:flutter/material.dart';

import '../app_theme.dart';

enum AppButtonVariant { primary, outline, text }

class AppButton extends StatelessWidget {
  final String label;
  final VoidCallback? onPressed;
  final bool loading;
  final bool expanded;
  final AppButtonVariant variant;
  final IconData? icon;
  final EdgeInsetsGeometry? padding;

  const AppButton({
    super.key,
    required this.label,
    this.onPressed,
    this.loading = false,
    this.expanded = true,
    this.variant = AppButtonVariant.primary,
    this.icon,
    this.padding,
  });

  @override
  Widget build(BuildContext context) {
    final bool disabled = onPressed == null || loading;

    Widget content;
    if (loading) {
      final Color spinnerColor =
          variant == AppButtonVariant.primary ? Colors.white : AppColors.primary;
      content = SizedBox(
        width: 20,
        height: 20,
        child: CircularProgressIndicator(
          strokeWidth: 2,
          valueColor: AlwaysStoppedAnimation<Color>(spinnerColor),
        ),
      );
    } else if (icon != null) {
      content = Row(
        mainAxisSize: MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: <Widget>[
          Icon(icon, size: 18),
          const SizedBox(width: 8),
          Text(label),
        ],
      );
    } else {
      content = Text(label);
    }

    final VoidCallback? effectiveOnPressed = disabled ? null : onPressed;

    Widget button;
    switch (variant) {
      case AppButtonVariant.primary:
        button = ElevatedButton(
          onPressed: effectiveOnPressed,
          style: padding == null ? null : ElevatedButton.styleFrom(padding: padding),
          child: content,
        );
        break;
      case AppButtonVariant.outline:
        button = OutlinedButton(
          onPressed: effectiveOnPressed,
          style: padding == null ? null : OutlinedButton.styleFrom(padding: padding),
          child: content,
        );
        break;
      case AppButtonVariant.text:
        button = TextButton(
          onPressed: effectiveOnPressed,
          style: padding == null ? null : TextButton.styleFrom(padding: padding),
          child: content,
        );
        break;
    }

    if (expanded) {
      return SizedBox(width: double.infinity, child: button);
    }
    return button;
  }
}
