import 'package:flutter/material.dart';

import '../../app_theme.dart';
import '../../models/order.dart';
import '../../services/admin_service.dart';
import '../../services/api_client.dart';
import '../../utils/formatters.dart';
import '../../utils/snackbar.dart';
import '../../widgets/app_network_image.dart';
import '../../widgets/empty_state.dart';
import '../../widgets/section_header.dart';
import '../../widgets/status_chip.dart';
import 'admin_categories_page.dart';
import 'admin_order_detail_page.dart';
import 'admin_orders_page.dart';
import 'admin_products_page.dart';

class AdminHomePage extends StatefulWidget {
  const AdminHomePage({super.key});

  @override
  State<AdminHomePage> createState() => _AdminHomePageState();
}

class _AdminHomePageState extends State<AdminHomePage> {
  final AdminService _service = AdminService();

  AdminStats _stats = const AdminStats();
  List<LowStockItem> _lowStock = <LowStockItem>[];
  List<Order> _recent = <Order>[];
  bool _loading = true;
  bool _loadedOnce = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool silent = false}) async {
    if (!silent) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }

    try {
      final AdminStats stats = await _service.fetchStats();
      final List<LowStockItem> lowStock = await _service.fetchLowStock();
      final List<Order> orders = await _service.fetchOrders();

      if (!mounted) return;
      setState(() {
        _stats = stats;
        _lowStock = lowStock;
        _recent = orders.take(5).toList();
        _loading = false;
        _loadedOnce = true;
        _error = null;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = error.message;
      });
      if (silent && _loadedOnce) {
        showAppSnackBar(context, error.message, isError: true);
      }
    }
  }

  Future<void> _open(Widget page) async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (BuildContext context) => page),
    );
    if (mounted) _load(silent: true);
  }

  Future<void> _openOrder(Order order) async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (BuildContext context) => AdminOrderDetailPage(order: order),
      ),
    );
    if (mounted) _load(silent: true);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Kelola Toko'),
        actions: <Widget>[
          IconButton(
            tooltip: 'Muat ulang',
            onPressed: _loading ? null : () => _load(),
            icon: const Icon(Icons.refresh),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator(strokeWidth: 2));
    }

    if (_error != null && !_loadedOnce) {
      return EmptyState(
        icon: Icons.cloud_off_outlined,
        title: 'Gagal memuat dashboard',
        message: _error!,
        actionLabel: 'Coba lagi',
        onAction: () => _load(),
      );
    }

    return RefreshIndicator(
      onRefresh: () => _load(silent: true),
      color: AppColors.primary,
      backgroundColor: AppColors.card,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        children: <Widget>[
          Row(
            children: <Widget>[
              Expanded(
                child: _StatCard(
                  label: 'Total Pesanan',
                  value: formatAngka(_stats.totalOrders),
                  icon: Icons.receipt_long_outlined,
                  iconColor: AppColors.primary,
                  iconBackground: AppColors.primarySoft,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _StatCard(
                  label: 'Pendapatan',
                  value: formatRupiah(_stats.revenue),
                  icon: Icons.payments_outlined,
                  iconColor: AppColors.success,
                  iconBackground: AppColors.successSoft,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: <Widget>[
              Expanded(
                child: _StatCard(
                  label: 'Produk Aktif',
                  value: formatAngka(_stats.totalProducts),
                  icon: Icons.inventory_2_outlined,
                  iconColor: AppColors.primary,
                  iconBackground: AppColors.primarySoft,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _StatCard(
                  label: 'Stok Rendah',
                  value: formatAngka(_stats.lowStock),
                  icon: Icons.warning_amber_outlined,
                  iconColor: AppColors.accent,
                  iconBackground: AppColors.accentSoft,
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          const SectionHeader(title: 'Kelola'),
          const SizedBox(height: 12),
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: <Widget>[
                Expanded(
                  child: _QuickTile(
                    icon: Icons.inventory_2_outlined,
                    label: 'Produk',
                    onTap: () => _open(const AdminProductsPage()),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _QuickTile(
                    icon: Icons.category_outlined,
                    label: 'Kategori',
                    onTap: () => _open(const AdminCategoriesPage()),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _QuickTile(
                    icon: Icons.receipt_long_outlined,
                    label: 'Pesanan',
                    onTap: () => _open(const AdminOrdersPage()),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          SectionHeader(
            title: 'Stok Rendah',
            subtitle: _lowStock.isEmpty
                ? 'Semua stok dalam kondisi aman'
                : '${_lowStock.length} produk perlu restock',
          ),
          const SizedBox(height: 12),
          if (_lowStock.isEmpty)
            const _NoteCard(
              icon: Icons.check_circle_outline,
              message: 'Tidak ada produk dengan stok rendah saat ini.',
            )
          else
            _LowStockCard(
              items: _lowStock,
              onTap: () => _open(const AdminProductsPage()),
            ),
          const SizedBox(height: 24),
          SectionHeader(
            title: 'Pesanan Terbaru',
            actionLabel: _recent.isEmpty ? null : 'Lihat semua',
            onAction: _recent.isEmpty ? null : () => _open(const AdminOrdersPage()),
          ),
          const SizedBox(height: 12),
          if (_recent.isEmpty)
            const _NoteCard(
              icon: Icons.receipt_long_outlined,
              message: 'Belum ada pesanan masuk.',
            )
          else
            _RecentOrdersCard(orders: _recent, onTap: _openOrder),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color iconColor;
  final Color iconBackground;

  const _StatCard({
    required this.label,
    required this.value,
    required this.icon,
    required this.iconColor,
    required this.iconBackground,
  });

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Container(
            width: 32,
            height: 32,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: iconBackground,
              borderRadius: BorderRadius.circular(AppRadius.sm),
            ),
            child: Icon(icon, size: 18, color: iconColor),
          ),
          const SizedBox(height: 10),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: textTheme.titleLarge?.copyWith(fontSize: 19, fontWeight: FontWeight.w700),
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
          ),
        ],
      ),
    );
  }
}

class _QuickTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _QuickTile({required this.icon, required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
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
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Container(
                width: 34,
                height: 34,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: AppColors.primarySoft,
                  borderRadius: BorderRadius.circular(AppRadius.sm),
                ),
                child: Icon(icon, size: 18, color: AppColors.primary),
              ),
              const SizedBox(height: 10),
              Text(
                label,
                style: Theme.of(context).textTheme.titleSmall?.copyWith(fontSize: 13),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NoteCard extends StatelessWidget {
  final IconData icon;
  final String message;

  const _NoteCard({required this.icon, required this.message});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Row(
        children: <Widget>[
          Icon(icon, size: 20, color: AppColors.textSecondary),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              message,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppColors.textSecondary,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}

class _LowStockCard extends StatelessWidget {
  final List<LowStockItem> items;
  final VoidCallback onTap;

  const _LowStockCard({required this.items, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Container(
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: <Widget>[
          for (int index = 0; index < items.length; index++) ...<Widget>[
            if (index > 0) const Divider(indent: 60),
            InkWell(
              onTap: onTap,
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  children: <Widget>[
                    SizedBox(
                      width: 36,
                      height: 36,
                      child: AppNetworkImage(
                        url: items[index].imageUrl,
                        borderRadius: BorderRadius.circular(AppRadius.sm),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        items[index].name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w500),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'Sisa ${items[index].stock}',
                      style: textTheme.bodySmall?.copyWith(
                        color: AppColors.error,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(width: 4),
                    const Icon(Icons.chevron_right, size: 18, color: AppColors.textSecondary),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _RecentOrdersCard extends StatelessWidget {
  final List<Order> orders;
  final void Function(Order order) onTap;

  const _RecentOrdersCard({required this.orders, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Container(
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: <Widget>[
          for (int index = 0; index < orders.length; index++) ...<Widget>[
            if (index > 0) const Divider(indent: 12, endIndent: 12),
            InkWell(
              onTap: () => onTap(orders[index]),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  children: <Widget>[
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Text(
                            orders[index].orderNumber,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.titleSmall?.copyWith(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${orders[index].recipientName} • ${formatRupiah(orders[index].total)}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    StatusChip.order(orders[index].status),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
