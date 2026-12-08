import 'package:flutter/material.dart';

import '../app_theme.dart';
import '../utils/formatters.dart';

enum StatusTone { neutral, primary, success, error }

class StatusChip extends StatelessWidget {
  final String label;
  final StatusTone tone;

  const StatusChip({super.key, required this.label, required this.tone});

  factory StatusChip.order(String status) {
    return StatusChip(label: orderStatusLabel(status), tone: _toneFor(status));
  }

  factory StatusChip.payment(String status) {
    return StatusChip(label: paymentStatusLabel(status), tone: _toneFor(status));
  }

  static StatusTone _toneFor(String status) {
    switch (status) {
      case 'completed':
      case 'success':
        return StatusTone.success;
      case 'cancelled':
      case 'failed':
        return StatusTone.error;
      case 'processing':
      case 'shipped':
        return StatusTone.primary;
      default:
        return StatusTone.neutral;
    }
  }

  Color get _background {
    switch (tone) {
      case StatusTone.neutral:
        return AppColors.neutralSoft;
      case StatusTone.primary:
        return AppColors.primarySoft;
      case StatusTone.success:
        return AppColors.successSoft;
      case StatusTone.error:
        return AppColors.errorSoft;
    }
  }

  Color get _foreground {
    switch (tone) {
      case StatusTone.neutral:
        return AppColors.textSecondary;
      case StatusTone.primary:
        return AppColors.primary;
      case StatusTone.success:
        return AppColors.success;
      case StatusTone.error:
        return AppColors.error;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: _background,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w600,
          color: _foreground,
        ),
      ),
    );
  }
}
