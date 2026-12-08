import 'package:flutter/material.dart';

import '../../app_theme.dart';
import '../../models/order.dart';
import '../../services/api_client.dart';
import '../../services/store_service.dart';
import '../../utils/formatters.dart';
import '../../utils/snackbar.dart';
import '../../widgets/app_network_image.dart';
import '../../widgets/empty_state.dart';
import '../../widgets/status_chip.dart';
import 'order_detail_page.dart';

class OrdersPage extends StatefulWidget {
  const OrdersPage({super.key});

  @override
  State<OrdersPage> createState() => _OrdersPageState();
}

class _OrdersPageState extends State<OrdersPage> {
  static const List<_FilterOption> _filters = <_FilterOption>[
    _FilterOption('Semua', null),
    _FilterOption('Menunggu', 'pending'),
    _FilterOption('Diproses', 'processing'),
    _FilterOption('Dikirim', 'shipped'),
    _FilterOption('Selesai', 'completed'),
    _FilterOption('Dibatalkan', 'cancelled'),
  ];

  final StoreService _service = StoreService();

  List<Order> _orders = <Order>[];
  bool _loading = true;
  String? _error;
  String? _statusFilter;
  int? _busyId;

  List<Order> get _filtered {
    if (_statusFilter == null) return _orders;
    return _orders.where((Order order) => order.status == _statusFilter).toList();
  }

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
      final List<Order> orders = await _service.fetchOrders();
      if (!mounted) return;
      setState(() {
        _orders = orders;
        _loading = false;
        _error = null;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = error.message;
      });
      if (silent && _orders.isNotEmpty) {
        showAppSnackBar(context, error.message, isError: true);
      }
    }
  }

  Future<void> _openDetail(Order order) async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (BuildContext context) => OrderDetailPage(order: order)),
    );
    if (mounted) _load(silent: true);
  }

  Future<void> _cancelOrder(Order order) async {
    final bool? confirmed = await showDialog<bool>(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: const Text('Batalkan pesanan?'),
          content: const Text('Pesanan akan dibatalkan dan stok produk dikembalikan.'),
          actions: <Widget>[
            TextButton(
              onPressed: () => Navigator.of(context).pop(false),
              child: const Text('Kembali'),
            ),
            TextButton(
              onPressed: () => Navigator.of(context).pop(true),
              style: TextButton.styleFrom(foregroundColor: AppColors.error),
              child: const Text('Batalkan'),
            ),
          ],
        );
      },
    );

    if (confirmed != true || !mounted) return;

    setState(() => _busyId = order.id);
    try {
      final Order updated = await _service.cancelOrder(order.id);
      if (!mounted) return;
      setState(() {
        _orders = _orders
            .map((Order item) => item.id == updated.id ? updated : item)
            .toList();
        _busyId = null;
      });
      showAppSnackBar(context, 'Pesanan dibatalkan.');
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _busyId = null);
      showAppSnackBar(context, error.message, isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final List<Order> orders = _filtered;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Pesanan'),
        actions: <Widget>[
          IconButton(
            tooltip: 'Muat ulang',
            onPressed: _loading ? null : () => _load(),
            icon: const Icon(Icons.refresh),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: Column(
        children: <Widget>[
          SizedBox(
            height: 40,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              itemCount: _filters.length,
              separatorBuilder: (BuildContext context, int index) => const SizedBox(width: 8),
              itemBuilder: (BuildContext context, int index) {
                final _FilterOption option = _filters[index];
                return _FilterChip(
                  label: option.label,
                  selected: _statusFilter == option.status,
                  onTap: () => setState(() => _statusFilter = option.status),
                );
              },
            ),
          ),
          const SizedBox(height: 12),
          Expanded(child: _buildContent(orders)),
        ],
      ),
    );
  }

  Widget _buildContent(List<Order> orders) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator(strokeWidth: 2));
    }

    if (_error != null && _orders.isEmpty) {
      return EmptyState(
        icon: Icons.cloud_off_outlined,
        title: 'Gagal memuat pesanan',
        message: _error!,
        actionLabel: 'Coba lagi',
        onAction: () => _load(),
      );
    }

    if (orders.isEmpty) {
      return EmptyState(
        icon: Icons.receipt_long_outlined,
        title: _statusFilter == null ? 'Belum ada pesanan' : 'Tidak ada pesanan',
        message: _statusFilter == null
            ? 'Pesanan yang kamu buat akan tampil di sini.'
            : 'Belum ada pesanan dengan status ini.',
      );
    }

    return RefreshIndicator(
      onRefresh: () => _load(silent: true),
      color: AppColors.primary,
      backgroundColor: AppColors.card,
      child: ListView.separated(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
        itemCount: orders.length,
        separatorBuilder: (BuildContext context, int index) => const SizedBox(height: 12),
        itemBuilder: (BuildContext context, int index) {
          final Order order = orders[index];
          return _OrderCard(
            order: order,
            busy: _busyId == order.id,
            onTap: () => _openDetail(order),
            onCancel: () => _cancelOrder(order),
          );
        },
      ),
    );
  }
}

class _OrderCard extends StatelessWidget {
  final Order order;
  final bool busy;
  final VoidCallback onTap;
  final VoidCallback onCancel;

  const _OrderCard({
    required this.order,
    required this.busy,
    required this.onTap,
    required this.onCancel,
  });

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;
    final OrderItem? first = order.items.isNotEmpty ? order.items.first : null;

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
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Row(
                children: <Widget>[
                  Expanded(
                    child: Text(
                      order.orderNumber,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.titleSmall?.copyWith(fontSize: 13, fontWeight: FontWeight.w600),
                    ),
                  ),
                  const SizedBox(width: 8),
                  StatusChip.order(order.status),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                '${formatTanggalSingkat(order.createdAt)} • ${order.totalQuantity} produk',
                style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
              ),
              const SizedBox(height: 12),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  if (first != null) ...<Widget>[
                    SizedBox(
                      width: 56,
                      height: 56,
                      child: AppNetworkImage(
                        url: first.productImage,
                        borderRadius: BorderRadius.circular(AppRadius.sm),
                      ),
                    ),
                    const SizedBox(width: 12),
                  ],
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          first?.productName ?? 'Pesanan',
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: textTheme.titleSmall?.copyWith(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w600,
                            height: 1.3,
                          ),
                        ),
                        if (order.items.length > 1) ...<Widget>[
                          const SizedBox(height: 4),
                          Text(
                            '+${order.items.length - 1} produk lainnya',
                            style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    formatRupiah(order.total),
                    style: textTheme.titleSmall?.copyWith(fontSize: 14, fontWeight: FontWeight.w700),
                  ),
                ],
              ),
              if (order.canCancel) ...<Widget>[
                const SizedBox(height: 6),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(
                    onPressed: busy ? null : onCancel,
                    style: TextButton.styleFrom(foregroundColor: AppColors.error),
                    child: Text(busy ? 'Membatalkan...' : 'Batalkan'),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _FilterOption {
  final String label;
  final String? status;

  const _FilterOption(this.label, this.status);
}

class _FilterChip extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _FilterChip({required this.label, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? AppColors.primary : AppColors.card,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(color: selected ? AppColors.primary : AppColors.divider),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
          child: Text(
            label,
            style: Theme.of(context).textTheme.labelLarge?.copyWith(
                  fontSize: 13,
                  color: selected ? Colors.white : AppColors.textSecondary,
                ),
          ),
        ),
      ),
    );
  }
}
