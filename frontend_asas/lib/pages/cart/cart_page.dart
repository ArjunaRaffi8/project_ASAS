import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../app_theme.dart';
import '../../models/cart_item.dart';
import '../../providers/cart_provider.dart';
import '../../utils/formatters.dart';
import '../../utils/snackbar.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_network_image.dart';
import '../../widgets/empty_state.dart';
import '../checkout/checkout_page.dart';

class CartPage extends StatefulWidget {
  final VoidCallback? onStartShopping;

  const CartPage({super.key, this.onStartShopping});

  @override
  State<CartPage> createState() => _CartPageState();
}

class _CartPageState extends State<CartPage> {
  final Set<int> _busy = <int>{};

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final CartProvider provider = context.read<CartProvider>();
      provider.load(silent: provider.cart != null);
    });
  }

  Future<void> _toggleSelected(CartItem item, bool selected) async {
    if (_busy.contains(item.id)) return;
    setState(() => _busy.add(item.id));

    final String? error = await context
        .read<CartProvider>()
        .setSelected(itemId: item.id, selected: selected);

    if (!mounted) return;
    setState(() => _busy.remove(item.id));

    if (error != null) showAppSnackBar(context, error, isError: true);
  }

  Future<void> _changeQuantity(CartItem item, int next) async {
    if (_busy.contains(item.id)) return;
    if (next < 1 || next > item.stock) return;

    setState(() => _busy.add(item.id));

    final String? error = await context
        .read<CartProvider>()
        .updateQuantity(itemId: item.id, quantity: next);

    if (!mounted) return;
    setState(() => _busy.remove(item.id));

    if (error != null) showAppSnackBar(context, error, isError: true);
  }

  Future<bool> _confirmDelete(CartItem item) async {
    final bool? result = await showDialog<bool>(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: const Text('Hapus item?'),
          content: Text('${item.name} akan dihapus dari keranjang.'),
          actions: <Widget>[
            TextButton(
              onPressed: () => Navigator.of(context).pop(false),
              child: const Text('Batal'),
            ),
            TextButton(
              onPressed: () => Navigator.of(context).pop(true),
              style: TextButton.styleFrom(foregroundColor: AppColors.error),
              child: const Text('Hapus'),
            ),
          ],
        );
      },
    );
    return result ?? false;
  }

  Future<bool> _onSwipeDelete(CartItem item) async {
    final bool confirmed = await _confirmDelete(item);
    if (!confirmed || !mounted) return false;

    final String? error = await context.read<CartProvider>().remove(item.id);
    if (!mounted) return false;

    if (error != null) {
      showAppSnackBar(context, error, isError: true);
    } else {
      showAppSnackBar(context, 'Item dihapus dari keranjang.');
    }
    return false;
  }

  void _goCheckout() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (BuildContext context) => const CheckoutPage()),
    );
  }

  void _startShopping() {
    if (widget.onStartShopping != null) {
      widget.onStartShopping!();
      return;
    }
    if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final CartProvider provider = context.watch<CartProvider>();
    final CartView? cart = provider.cart;
    final bool hasItems = cart != null && cart.items.isNotEmpty;

    return Scaffold(
      appBar: AppBar(title: const Text('Keranjang')),
      body: _buildBody(provider, cart),
      bottomNavigationBar: hasItems ? _buildBottomBar(cart) : null,
    );
  }

  Widget _buildBody(CartProvider provider, CartView? cart) {
    if (provider.loading && cart == null) {
      return const Center(child: CircularProgressIndicator(strokeWidth: 2));
    }

    if (provider.error != null && cart == null) {
      return EmptyState(
        icon: Icons.cloud_off_outlined,
        title: 'Gagal memuat keranjang',
        message: provider.error!,
        actionLabel: 'Coba lagi',
        onAction: () => provider.load(),
      );
    }

    if (cart == null || cart.items.isEmpty) {
      return EmptyState(
        icon: Icons.shopping_bag_outlined,
        title: 'Keranjang masih kosong',
        message: 'Yuk mulai belanja perlengkapan lari favoritmu.',
        actionLabel: 'Mulai Belanja',
        onAction: _startShopping,
      );
    }

    return RefreshIndicator(
      onRefresh: () => provider.load(silent: true),
      color: AppColors.primary,
      backgroundColor: AppColors.card,
      child: ListView.separated(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        itemCount: cart.items.length,
        separatorBuilder: (BuildContext context, int index) => const SizedBox(height: 12),
        itemBuilder: (BuildContext context, int index) {
          final CartItem item = cart.items[index];
          final bool busy = _busy.contains(item.id);

          return Dismissible(
            key: ValueKey<int>(item.id),
            direction: DismissDirection.endToStart,
            confirmDismiss: (DismissDirection direction) => _onSwipeDelete(item),
            background: Container(
              alignment: Alignment.centerRight,
              padding: const EdgeInsets.only(right: 20),
              decoration: BoxDecoration(
                color: AppColors.errorSoft,
                borderRadius: BorderRadius.circular(AppRadius.lg),
              ),
              child: const Icon(Icons.delete_outline, color: AppColors.error, size: 22),
            ),
            child: _CartItemTile(
              item: item,
              busy: busy,
              onSelected: (bool value) => _toggleSelected(item, value),
              onDecrease: () => _changeQuantity(item, item.quantity - 1),
              onIncrease: () => _changeQuantity(item, item.quantity + 1),
            ),
          );
        },
      ),
    );
  }

  Widget _buildBottomBar(CartView cart) {
    final bool canCheckout = cart.summary.selectedQuantity > 0;

    return Container(
      decoration: const BoxDecoration(
        color: AppColors.card,
        border: Border(top: BorderSide(color: AppColors.divider)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: <Widget>[
                  Text(
                    '${cart.summary.selectedQuantity} item dipilih',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: AppColors.textSecondary,
                        ),
                  ),
                  Text(
                    formatRupiah(cart.summary.subtotal),
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              AppButton(
                label: 'Checkout',
                onPressed: canCheckout ? _goCheckout : null,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CartItemTile extends StatelessWidget {
  final CartItem item;
  final bool busy;
  final ValueChanged<bool> onSelected;
  final VoidCallback onDecrease;
  final VoidCallback onIncrease;

  const _CartItemTile({
    required this.item,
    required this.busy,
    required this.onSelected,
    required this.onDecrease,
    required this.onIncrease,
  });

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Container(
      padding: const EdgeInsets.fromLTRB(8, 12, 12, 12),
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          SizedBox(
            width: 28,
            child: Checkbox(
              value: item.selected && item.available,
              activeColor: AppColors.primary,
              materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
              visualDensity: VisualDensity.compact,
              side: const BorderSide(color: AppColors.divider),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
              onChanged: item.available && !busy
                  ? (bool? value) => onSelected(value ?? false)
                  : null,
            ),
          ),
          const SizedBox(width: 4),
          SizedBox(
            width: 72,
            height: 72,
            child: AppNetworkImage(
              url: item.imageUrl,
              borderRadius: BorderRadius.circular(AppRadius.sm),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  item.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: textTheme.titleSmall?.copyWith(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w600,
                    height: 1.3,
                  ),
                ),
                if (item.size.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text(
                      'Ukuran ${item.size}',
                      style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                    ),
                  ),
                if (!item.available)
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text(
                      'Stok tidak tersedia',
                      style: textTheme.bodySmall?.copyWith(color: AppColors.error),
                    ),
                  ),
                const SizedBox(height: 8),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: <Widget>[
                    Text(
                      formatRupiah(item.price),
                      style: textTheme.titleSmall?.copyWith(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    _CartStepper(
                      quantity: item.quantity,
                      canDecrease: !busy && item.available && item.quantity > 1,
                      canIncrease: !busy && item.available && item.quantity < item.stock,
                      onDecrease: onDecrease,
                      onIncrease: onIncrease,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _CartStepper extends StatelessWidget {
  final int quantity;
  final bool canDecrease;
  final bool canIncrease;
  final VoidCallback onDecrease;
  final VoidCallback onIncrease;

  const _CartStepper({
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
          width: 32,
          child: Text(
            '$quantity',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.labelLarge,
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
          width: 30,
          height: 30,
          child: Icon(
            icon,
            size: 16,
            color: enabled ? AppColors.textPrimary : AppColors.divider,
          ),
        ),
      ),
    );
  }
}
