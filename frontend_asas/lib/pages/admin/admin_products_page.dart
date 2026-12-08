import 'dart:async';

import 'package:flutter/material.dart';

import '../../app_theme.dart';
import '../../models/product.dart';
import '../../services/admin_service.dart';
import '../../services/api_client.dart';
import '../../utils/formatters.dart';
import '../../utils/snackbar.dart';
import '../../widgets/app_network_image.dart';
import '../../widgets/badge_pill.dart';
import '../../widgets/empty_state.dart';
import 'admin_product_form_page.dart';

enum _ProductAction { edit, stock, toggleActive }

class AdminProductsPage extends StatefulWidget {
  const AdminProductsPage({super.key});

  @override
  State<AdminProductsPage> createState() => _AdminProductsPageState();
}

class _AdminProductsPageState extends State<AdminProductsPage> {
  final AdminService _service = AdminService();
  final TextEditingController _search = TextEditingController();

  Timer? _debounce;
  List<Product> _products = <Product>[];
  bool _loading = true;
  String? _error;
  String _query = '';

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _search.dispose();
    super.dispose();
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), () {
      final String next = value.trim();
      if (next == _query) return;
      _query = next;
      _load();
    });
  }

  Future<void> _load({bool silent = false}) async {
    if (!silent) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }

    try {
      final ProductPage page = await _service.fetchProducts(
        search: _query.isEmpty ? null : _query,
      );
      if (!mounted) return;
      setState(() {
        _products = page.items;
        _loading = false;
        _error = null;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = error.message;
      });
      if (silent && _products.isNotEmpty) {
        showAppSnackBar(context, error.message, isError: true);
      }
    }
  }

  void _replace(Product updated) {
    setState(() {
      _products = _products
          .map((Product product) => product.id == updated.id ? updated : product)
          .toList();
    });
  }

  Future<void> _openForm([Product? product]) async {
    final bool? changed = await Navigator.of(context).push<bool>(
      MaterialPageRoute<bool>(
        builder: (BuildContext context) => AdminProductFormPage(product: product),
      ),
    );
    if (changed == true && mounted) _load(silent: true);
  }

  Future<void> _editStock(Product product) async {
    final TextEditingController controller = TextEditingController(text: '${product.stock}');

    final int? result = await showDialog<int>(
      context: context,
      builder: (BuildContext context) {
        String? localError;
        return StatefulBuilder(
          builder: (BuildContext context, StateSetter setDialogState) {
            return AlertDialog(
              title: const Text('Ubah stok'),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    product.name,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: AppColors.textSecondary,
                        ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: controller,
                    autofocus: true,
                    keyboardType: TextInputType.number,
                    decoration: InputDecoration(
                      hintText: '0',
                      errorText: localError,
                    ),
                  ),
                ],
              ),
              actions: <Widget>[
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('Batal'),
                ),
                TextButton(
                  onPressed: () {
                    final int? value = int.tryParse(controller.text.trim());
                    if (value == null || value < 0) {
                      setDialogState(() => localError = 'Masukkan angka stok yang valid.');
                      return;
                    }
                    Navigator.of(context).pop(value);
                  },
                  child: const Text('Simpan'),
                ),
              ],
            );
          },
        );
      },
    );

    controller.dispose();
    if (result == null || !mounted) return;

    try {
      final Product updated = await _service.updateStock(id: product.id, stock: result);
      if (!mounted) return;
      _replace(updated);
      showAppSnackBar(context, 'Stok diperbarui.');
    } on ApiException catch (error) {
      if (!mounted) return;
      showAppSnackBar(context, error.message, isError: true);
    }
  }

  Future<void> _toggleActive(Product product) async {
    if (product.isActive) {
      final bool? confirmed = await showDialog<bool>(
        context: context,
        builder: (BuildContext context) {
          return AlertDialog(
            title: const Text('Nonaktifkan produk?'),
            content: Text(
              '"${product.name}" tidak akan tampil di toko. Kamu bisa mengaktifkannya kembali nanti.',
            ),
            actions: <Widget>[
              TextButton(
                onPressed: () => Navigator.of(context).pop(false),
                child: const Text('Batal'),
              ),
              TextButton(
                onPressed: () => Navigator.of(context).pop(true),
                style: TextButton.styleFrom(foregroundColor: AppColors.error),
                child: const Text('Nonaktifkan'),
              ),
            ],
          );
        },
      );
      if (confirmed != true || !mounted) return;
    }

    try {
      final Product updated = product.isActive
          ? await _service.deleteProduct(product.id)
          : await _service.updateProduct(product.id, <String, dynamic>{'isActive': true});
      if (!mounted) return;
      _replace(updated);
      showAppSnackBar(
        context,
        product.isActive ? 'Produk dinonaktifkan.' : 'Produk diaktifkan.',
      );
    } on ApiException catch (error) {
      if (!mounted) return;
      showAppSnackBar(context, error.message, isError: true);
    }
  }

  void _onAction(Product product, _ProductAction action) {
    switch (action) {
      case _ProductAction.edit:
        _openForm(product);
        break;
      case _ProductAction.stock:
        _editStock(product);
        break;
      case _ProductAction.toggleActive:
        _toggleActive(product);
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Kelola Produk'),
        actions: <Widget>[
          IconButton(
            tooltip: 'Muat ulang',
            onPressed: _loading ? null : () => _load(),
            icon: const Icon(Icons.refresh),
          ),
          const SizedBox(width: 4),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openForm(),
        icon: const Icon(Icons.add),
        label: const Text('Produk'),
      ),
      body: Column(
        children: <Widget>[
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: TextField(
              controller: _search,
              onChanged: _onSearchChanged,
              textInputAction: TextInputAction.search,
              decoration: const InputDecoration(
                hintText: 'Cari produk',
                prefixIcon: Icon(Icons.search, size: 20),
              ),
            ),
          ),
          Expanded(child: _buildList()),
        ],
      ),
    );
  }

  Widget _buildList() {
    if (_loading && _products.isEmpty) {
      return const Center(child: CircularProgressIndicator(strokeWidth: 2));
    }

    if (_error != null && _products.isEmpty) {
      return EmptyState(
        icon: Icons.cloud_off_outlined,
        title: 'Gagal memuat produk',
        message: _error!,
        actionLabel: 'Coba lagi',
        onAction: () => _load(),
      );
    }

    if (_products.isEmpty) {
      return EmptyState(
        icon: Icons.inventory_2_outlined,
        title: _query.isEmpty ? 'Belum ada produk' : 'Produk tidak ditemukan',
        message: _query.isEmpty
            ? 'Tambahkan produk pertama untuk mulai berjualan.'
            : 'Coba gunakan kata kunci lain.',
        actionLabel: _query.isEmpty ? 'Tambah Produk' : null,
        onAction: _query.isEmpty ? () => _openForm() : null,
      );
    }

    return Stack(
      children: <Widget>[
        RefreshIndicator(
          onRefresh: () => _load(silent: true),
          color: AppColors.primary,
          backgroundColor: AppColors.card,
          child: ListView.separated(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 96),
            itemCount: _products.length,
            separatorBuilder: (BuildContext context, int index) => const SizedBox(height: 12),
            itemBuilder: (BuildContext context, int index) {
              final Product product = _products[index];
              return _AdminProductCard(
                product: product,
                onTap: () => _openForm(product),
                onAction: (_ProductAction action) => _onAction(product, action),
              );
            },
          ),
        ),
        if (_loading)
          const Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: LinearProgressIndicator(minHeight: 2),
          ),
      ],
    );
  }
}

class _AdminProductCard extends StatelessWidget {
  final Product product;
  final VoidCallback onTap;
  final void Function(_ProductAction action) onAction;

  const _AdminProductCard({
    required this.product,
    required this.onTap,
    required this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;
    final String categoryName = product.category?.name ?? 'Tanpa kategori';
    final bool lowStock = product.stock <= 5;

    return Material(
      color: AppColors.card,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        side: const BorderSide(color: AppColors.divider),
      ),
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 12, 4, 12),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              SizedBox(
                width: 60,
                height: 60,
                child: AppNetworkImage(
                  url: product.primaryImage,
                  borderRadius: BorderRadius.circular(AppRadius.sm),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      product.name,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.titleSmall?.copyWith(fontSize: 13.5, height: 1.3),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      categoryName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 8,
                      runSpacing: 4,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: <Widget>[
                        Text(
                          formatRupiah(product.price),
                          style: textTheme.titleSmall?.copyWith(fontSize: 13, fontWeight: FontWeight.w700),
                        ),
                        Text(
                          'Stok ${product.stock}',
                          style: textTheme.bodySmall?.copyWith(
                            color: lowStock ? AppColors.error : AppColors.textSecondary,
                            fontWeight: lowStock ? FontWeight.w600 : FontWeight.w400,
                          ),
                        ),
                        if (!product.isActive)
                          const BadgePill(label: 'Nonaktif', tone: BadgeTone.neutral),
                      ],
                    ),
                  ],
                ),
              ),
              PopupMenuButton<_ProductAction>(
                tooltip: 'Aksi produk',
                onSelected: onAction,
                icon: const Icon(Icons.more_vert, size: 20),
                itemBuilder: (BuildContext context) {
                  return <PopupMenuEntry<_ProductAction>>[
                    const PopupMenuItem<_ProductAction>(
                      value: _ProductAction.edit,
                      child: _MenuRow(icon: Icons.edit_outlined, label: 'Edit'),
                    ),
                    const PopupMenuItem<_ProductAction>(
                      value: _ProductAction.stock,
                      child: _MenuRow(icon: Icons.inventory_2_outlined, label: 'Ubah stok'),
                    ),
                    PopupMenuItem<_ProductAction>(
                      value: _ProductAction.toggleActive,
                      child: _MenuRow(
                        icon: product.isActive
                            ? Icons.visibility_off_outlined
                            : Icons.visibility_outlined,
                        label: product.isActive ? 'Nonaktifkan' : 'Aktifkan',
                        danger: product.isActive,
                      ),
                    ),
                  ];
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MenuRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool danger;

  const _MenuRow({required this.icon, required this.label, this.danger = false});

  @override
  Widget build(BuildContext context) {
    final Color color = danger ? AppColors.error : AppColors.textPrimary;

    return Row(
      children: <Widget>[
        Icon(icon, size: 18, color: danger ? AppColors.error : AppColors.textSecondary),
        const SizedBox(width: 10),
        Text(
          label,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: color),
        ),
      ],
    );
  }
}
