import 'package:flutter/material.dart';

import '../app_theme.dart';

class AppNetworkImage extends StatelessWidget {
  final String url;
  final BoxFit fit;
  final double? width;
  final double? height;
  final BorderRadius? borderRadius;

  const AppNetworkImage({
    super.key,
    required this.url,
    this.fit = BoxFit.cover,
    this.width,
    this.height,
    this.borderRadius,
  });

  @override
  Widget build(BuildContext context) {
    final String trimmed = url.trim();

    Widget content;
    if (trimmed.isEmpty) {
      content = _placeholder(Icons.image_outlined);
    } else {
      content = Image.network(
        trimmed,
        fit: fit,
        width: width,
        height: height,
        gaplessPlayback: true,
        loadingBuilder: (BuildContext context, Widget child, ImageChunkEvent? progress) {
          if (progress == null) return child;
          return _placeholder(Icons.image_outlined);
        },
        errorBuilder: (BuildContext context, Object error, StackTrace? stackTrace) {
          return _placeholder(Icons.broken_image_outlined);
        },
      );
    }

    if (borderRadius != null) {
      return ClipRRect(borderRadius: borderRadius!, child: content);
    }
    return content;
  }

  Widget _placeholder(IconData icon) {
    return ColoredBox(
      color: AppColors.skeleton,
      child: Center(
        child: Icon(
          icon,
          size: 26,
          color: AppColors.textSecondary.withValues(alpha: 0.6),
        ),
      ),
    );
  }
}
