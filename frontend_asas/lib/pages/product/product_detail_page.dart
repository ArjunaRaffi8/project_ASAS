import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../app_theme.dart';
import '../../models/product.dart';
import '../../providers/cart_provider.dart';
import '../../utils/formatters.dart';
import '../../utils/snackbar.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_network_image.dart';
import '../../widgets/badge_pill.dart';
import '../../widgets/cart_icon_button.dart';

class ProductDetailPage extends StatefulWidget {
  final Product product;

  const ProductDetailPage({super.key, required this.product});

  @override
  State<ProductDetailPage> createState() => _ProductDetailPageState();
}

class _ProductDetailPageState extends State<ProductDetailPage> {
  late final Product _product = widget.product;
  late String _selectedSize = _product.sizes.isNotEmpty ? _product.sizes.first : '';
  int _quantity = 1;
  int _imageIndex = 0;
  bool _adding = false;

  List<String> get _images {
    final List<String> images = <String>[];
    final String main = _product.imageUrl.trim();
    if (main.isNotEmpty) images.add(main);
    for (final String image in _product.gallery) {
      final String trimmed = image.trim();
      if (trimmed.isNotEmpty && !images.contains(trimmed)) images.add(trimmed);
    }
    if (images.isEmpty && _product.primaryImage.isNotEmpty) {
      images.add(_product.primaryImage);
    }
    return images;
  }

  String get _currentImage {
    final List<String> images = _images;
    if (images.isEmpty) return '';
    if (_imageIndex >= images.length) return images.last;
    return images[_imageIndex];
  }

  Future<void> _addToCart() async {
    if (_product.isOutOfStock) return;

    final CartProvider cart = context.read<CartProvider>();
    setState(() => _adding = true);
    final String? error = await cart.add(
      productId: _product.id,
      quantity: _quantity,
      size: _selectedSize,
    );

    if (!mounted) return;
    setState(() => _adding = false);

    if (error != null) {
      showAppSnackBar(context, error, isError: true);
    } else {
      showAppSnackBar(context, 'Ditambahkan ke keranjang.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;
    final List<String> images = _images;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Detail Produk'),
        actions: <Widget>[
          const CartIconButton(),
          const SizedBox(width: 4),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            AspectRatio(
              aspectRatio: 1,
              child: AppNetworkImage(url: _currentImage),
            ),
            if (images.length > 1)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                child: SizedBox(
                  height: 64,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: images.length,
                    separatorBuilder: (BuildContext context, int index) => const SizedBox(width: 8),
                    itemBuilder: (BuildContext context, int index) {
                      final bool selected = index == _imageIndex;
                      return GestureDetector(
                        onTap: () => setState(() => _imageIndex = index),
                        child: Container(
                          width: 64,
                          height: 64,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(AppRadius.sm),
                            border: Border.all(
                              color: selected ? AppColors.primary : AppColors.divider,
                              width: selected ? 1.5 : 1,
                            ),
                          ),
                          child: AppNetworkImage(
                            url: images[index],
                            borderRadius: BorderRadius.circular(AppRadius.sm),
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  if (_product.badgeLabel.isNotEmpty) ...<Widget>[
                    BadgePill(
                      label: _product.badgeLabel,
                      tone: _product.badge == 'sale' ? BadgeTone.accent : BadgeTone.primary,
                    ),
                    const SizedBox(height: 10),
                  ],
                  Text(
                    _product.name,
                    style: textTheme.headlineSmall?.copyWith(fontSize: 20, height: 1.35),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: <Widget>[
                      Text(
                        formatRupiah(_product.price),
                        style: textTheme.titleLarge?.copyWith(
                          fontSize: 22,
                          fontWeight: FontWeight.w700,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      if (_product.hasDiscount) ...<Widget>[
                        const SizedBox(width: 8),
                        Padding(
                          padding: const EdgeInsets.only(bottom: 3),
                          child: Text(
                            formatRupiah(_product.compareAtPrice!),
                            style: textTheme.bodyMedium?.copyWith(
                              color: AppColors.textSecondary,
                              decoration: TextDecoration.lineThrough,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Padding(
                          padding: const EdgeInsets.only(bottom: 3),
                          child: BadgePill(
                            label: '-${_product.discountPercent}%',
                            tone: BadgeTone.accent,
                          ),
                        ),
                      ],
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: <Widget>[
                      if (_product.soldCount > 0) ...<Widget>[
                        Text(
                          '${formatAngka(_product.soldCount)} terjual',
                          style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                        ),
                        const SizedBox(width: 12),
                      ],
                      Icon(
                        Icons.circle,
                        size: 5,
                        color: AppColors.textSecondary.withValues(alpha: 0.6),
                      ),
                      const SizedBox(width: 12),
                      Text(
                        _product.isOutOfStock
                            ? 'Stok habis'
                            : _product.isLowStock
                                ? 'Stok tersisa ${_product.stock}'
                                : 'Stok ${_product.stock}',
                        style: textTheme.bodySmall?.copyWith(
                          color: _product.isOutOfStock ? AppColors.error : AppColors.textSecondary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  const Divider(),
                  if (_product.sizes.isNotEmpty) ...<Widget>[
                    const SizedBox(height: 20),
                    Text('Ukuran', style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600)),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: _product.sizes.map((String size) {
                        final bool selected = size == _selectedSize;
                        return GestureDetector(
                          onTap: () => setState(() => _selectedSize = size),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 150),
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                            decoration: BoxDecoration(
                              color: selected ? AppColors.primarySoft : AppColors.card,
                              borderRadius: BorderRadius.circular(AppRadius.sm),
                              border: Border.all(
                                color: selected ? AppColors.primary : AppColors.divider,
                              ),
                            ),
                            child: Text(
                              size,
                              style: textTheme.labelLarge?.copyWith(
                                color: selected ? AppColors.primary : AppColors.textSecondary,
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 24),
                  ],
                  const SizedBox(height: 4),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: <Widget>[
                      Text('Jumlah', style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600)),
                      _QuantityStepper(
                        quantity: _quantity,
                        canDecrease: _quantity > 1,
                        canIncrease: _quantity < _product.stock,
                        onDecrease: () => setState(() => _quantity--),
                        onIncrease: () => setState(() => _quantity++),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  const Divider(),
                  const SizedBox(height: 20),
                  Text('Deskripsi', style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600)),
                  const SizedBox(height: 8),
                  Text(
                    _product.description,
                    style: textTheme.bodyMedium?.copyWith(
                      color: AppColors.textSecondary,
                      height: 1.7,
                    ),
                  ),
                  const SizedBox(height: 24),
                ],
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: AppColors.card,
          border: Border(top: BorderSide(color: AppColors.divider)),
        ),
        child: SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            child: Row(
              children: <Widget>[
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        'Total',
                        style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        formatRupiah(_product.price * _quantity),
                        style: textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  flex: 2,
                  child: AppButton(
                    label: _product.isOutOfStock ? 'Stok Habis' : 'Tambah ke Keranjang',
                    icon: _product.isOutOfStock ? null : Icons.add_shopping_cart_outlined,
                    loading: _adding,
                    onPressed: _product.isOutOfStock ? null : _addToCart,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _QuantityStepper extends StatelessWidget {
  final int quantity;
  final bool canDecrease;
  final bool canIncrease;
  final VoidCallback onDecrease;
  final VoidCallback onIncrease;

  const _QuantityStepper({
    required this.quantity,
    required this.canDecrease,
    required this.canIncrease,
    required this.onDecrease,
    required this.onIncrease,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: <Widget>[
        _StepButton(icon: Icons.remove, enabled: canDecrease, onTap: onDecrease),
        SizedBox(
          width: 44,
          child: Text(
            '$quantity',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600),
          ),
        ),
        _StepButton(icon: Icons.add, enabled: canIncrease, onTap: onIncrease),
      ],
    );
  }
}

class _StepButton extends StatelessWidget {
  final IconData icon;
  final bool enabled;
  final VoidCallback onTap;

  const _StepButton({required this.icon, required this.enabled, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.card,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.sm),
        side: const BorderSide(color: AppColors.divider),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.sm),
        onTap: enabled ? onTap : null,
        child: SizedBox(
          width: 40,
          height: 40,
          child: Icon(
            icon,
            size: 18,
            color: enabled ? AppColors.textPrimary : AppColors.divider,
          ),
        ),
      ),
    );
  }
}
