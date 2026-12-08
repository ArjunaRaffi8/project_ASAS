import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../app_theme.dart';
import '../pages/cart/cart_page.dart';
import '../providers/cart_provider.dart';

class CartIconButton extends StatelessWidget {
  final VoidCallback? onTap;

  const CartIconButton({super.key, this.onTap});

  @override
  Widget build(BuildContext context) {
    final int count = context.watch<CartProvider>().badgeCount;

    return IconButton(
      tooltip: 'Keranjang',
      onPressed: onTap ??
          () {
            Navigator.of(context).push(
              MaterialPageRoute<void>(builder: (BuildContext context) => const CartPage()),
            );
          },
      icon: Stack(
        clipBehavior: Clip.none,
        children: <Widget>[
          const Icon(Icons.shopping_bag_outlined, size: 22),
          if (count > 0)
            Positioned(
              right: -8,
              top: -6,
              child: Container(
                constraints: const BoxConstraints(minWidth: 16, minHeight: 16),
                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: AppColors.accent,
                  borderRadius: BorderRadius.circular(9),
                ),
                child: Text(
                  count > 99 ? '99+' : '$count',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 9.5,
                    fontWeight: FontWeight.w700,
                    height: 1.2,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
