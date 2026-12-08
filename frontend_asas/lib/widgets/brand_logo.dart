import 'package:flutter/material.dart';

import '../app_theme.dart';

class BrandLogo extends StatelessWidget {
  final bool large;

  const BrandLogo({super.key, this.large = false});

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;
    final double boxSize = large ? 52 : 40;
    final double iconSize = large ? 28 : 22;

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        Container(
          width: boxSize,
          height: boxSize,
          decoration: BoxDecoration(
            color: AppColors.primary,
            borderRadius: BorderRadius.circular(large ? 14 : 11),
          ),
          child: Icon(Icons.directions_run, color: Colors.white, size: iconSize),
        ),
        SizedBox(width: large ? 14 : 10),
        Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Text(
              'RUNSTORE',
              style: (large ? textTheme.headlineSmall : textTheme.titleLarge)?.copyWith(
                color: AppColors.primary,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.6,
              ),
            ),
            if (large)
              Text(
                'PERLENGKAPAN LARI',
                style: textTheme.bodySmall?.copyWith(
                  color: AppColors.textSecondary,
                  fontSize: 10,
                  letterSpacing: 2.4,
                  fontWeight: FontWeight.w500,
                ),
              ),
          ],
        ),
      ],
    );
  }
}
