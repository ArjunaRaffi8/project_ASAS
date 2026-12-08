import 'package:flutter/material.dart';

import '../../app_theme.dart';
import '../../utils/formatters.dart';

const List<String> _orderStatuses = <String>[
  'pending',
  'processing',
  'shipped',
  'completed',
  'cancelled',
];

IconData _iconFor(String status) {
  switch (status) {
    case 'processing':
      return Icons.inventory_2_outlined;
    case 'shipped':
      return Icons.local_shipping_outlined;
    case 'completed':
      return Icons.check_circle_outline;
    case 'cancelled':
      return Icons.cancel_outlined;
    default:
      return Icons.schedule;
  }
}

Future<String?> pickOrderStatus(BuildContext context, String current) {
  return showModalBottomSheet<String>(
    context: context,
    useSafeArea: true,
    builder: (BuildContext context) {
      final TextTheme textTheme = Theme.of(context).textTheme;

      return SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Text(
                'Ubah status pesanan',
                style: textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              for (final String status in _orderStatuses)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: Icon(
                    _iconFor(status),
                    color: status == current ? AppColors.primary : AppColors.textSecondary,
                  ),
                  title: Text(
                    orderStatusLabel(status),
                    style: textTheme.bodyMedium?.copyWith(
                      fontWeight: status == current ? FontWeight.w600 : FontWeight.w400,
                      color: status == current ? AppColors.primary : AppColors.textPrimary,
                    ),
                  ),
                  trailing: status == current
                      ? const Icon(Icons.check, size: 20, color: AppColors.primary)
                      : null,
                  onTap: () => Navigator.of(context).pop(status),
                ),
            ],
          ),
        ),
      );
    },
  );
}
