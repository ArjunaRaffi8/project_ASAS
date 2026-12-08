import 'package:flutter/material.dart';

import '../../app_theme.dart';
import '../../models/order.dart';
import '../../services/admin_service.dart';
import '../../services/api_client.dart';
import '../../utils/formatters.dart';
import '../../utils/snackbar.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_network_image.dart';
import '../../widgets/section_header.dart';
import '../../widgets/status_chip.dart';
import 'admin_status_picker.dart';

class AdminOrderDetailPage extends StatefulWidget {
  final Order order;

  const AdminOrderDetailPage({super.key, required this.order});

  @override
  State<AdminOrderDetailPage> createState() => _AdminOrderDetailPageState();
}

class _AdminOrderDetailPageState extends State<AdminOrderDetailPage> {
  final AdminService _service = AdminService();

  late Order _order = widget.order;
  bool _updating = false;

  Future<void> _changeStatus() async {
    final String? selected = await pickOrderStatus(context, _order.status);
    if (selected == null || selected == _order.status || !mounted) return;

    setState(() => _updating = true);
    try {
      final Order updated = await _service.updateOrderStatus(orderId: _order.id, status: selected);
      if (!mounted) return;
      setState(() {
        _order = updated;
        _updating = false;
      });
      showAppSnackBar(context, 'Status pesanan diperbarui.');
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _updating = false);
      showAppSnackBar(context, error.message, isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Detail Pesanan')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        children: <Widget>[
          _InfoCard(
            children: <Widget>[
              Row(
                children: <Widget>[
                  Expanded(
                    child: Text(
                      _order.orderNumber,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                    ),
                  ),
                  const SizedBox(width: 8),
                  StatusChip.order(_order.status),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                formatTanggal(_order.createdAt),
                style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
              ),
              const SizedBox(height: 16),
              AppButton(
                label: 'Ubah Status',
                variant: AppButtonVariant.outline,
                icon: Icons.swap_horiz,
                loading: _updating,
                onPressed: _changeStatus,
              ),
            ],
          ),
          const SizedBox(height: 24),
          const SectionHeader(title: 'Penerima'),
          const SizedBox(height: 12),
          _InfoCard(
            children: <Widget>[
              _KeyValue(label: 'Nama', value: _order.recipientName),
              const SizedBox(height: 12),
              _KeyValue(label: 'Telepon', value: _order.phone),
              const SizedBox(height: 12),
              _KeyValue(label: 'Alamat', value: _order.fullAddress),
              if (_order.note != null && _order.note!.isNotEmpty) ...<Widget>[
                const SizedBox(height: 12),
                _KeyValue(label: 'Catatan', value: _order.note!),
              ],
            ],
          ),
          const SizedBox(height: 24),
          const SectionHeader(title: 'Produk'),
          const SizedBox(height: 12),
          _InfoCard(
            children: <Widget>[
              if (_order.items.isEmpty)
                Text(
                  'Tidak ada produk pada pesanan ini.',
                  style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                )
              else
                for (int index = 0; index < _order.items.length; index++) ...<Widget>[
                  if (index > 0) const Padding(
                    padding: EdgeInsets.symmetric(vertical: 12),
                    child: Divider(),
                  ),
                  _OrderItemRow(item: _order.items[index]),
                ],
            ],
          ),
          const SizedBox(height: 24),
          const SectionHeader(title: 'Pembayaran'),
          const SizedBox(height: 12),
          _InfoCard(
            children: <Widget>[
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: <Widget>[
                  Text(
                    'Metode',
                    style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                  ),
                  Text(
                    _order.paymentMethod.toUpperCase(),
                    style: textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w500),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: <Widget>[
                  Text(
                    'Status pembayaran',
                    style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                  ),
                  StatusChip.payment(_order.paymentStatus),
                ],
              ),
              const SizedBox(height: 12),
              const Divider(),
              const SizedBox(height: 12),
              _CostRow(label: 'Subtotal', value: formatRupiah(_order.subtotal)),
              const SizedBox(height: 8),
              _CostRow(
                label: 'Ongkos kirim',
                value: _order.shippingCost == 0 ? 'Gratis' : formatRupiah(_order.shippingCost),
              ),
              if (_order.discount > 0) ...<Widget>[
                const SizedBox(height: 8),
                _CostRow(label: 'Diskon', value: '-${formatRupiah(_order.discount)}'),
              ],
              const SizedBox(height: 12),
              const Divider(),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: <Widget>[
                  Text('Total', style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600)),
                  Text(
                    formatRupiah(_order.total),
                    style: textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _InfoCard extends StatelessWidget {
  final List<Widget> children;

  const _InfoCard({required this.children});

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
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: children,
      ),
    );
  }
}

class _KeyValue extends StatelessWidget {
  final String label;
  final String value;

  const _KeyValue({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Text(
          label,
          style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
        ),
        const SizedBox(height: 2),
        Text(value, style: textTheme.bodyMedium),
      ],
    );
  }
}

class _OrderItemRow extends StatelessWidget {
  final OrderItem item;

  const _OrderItemRow({required this.item});

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        SizedBox(
          width: 48,
          height: 48,
          child: AppNetworkImage(
            url: item.productImage,
            borderRadius: BorderRadius.circular(AppRadius.sm),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Text(
                item.productName,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: textTheme.titleSmall?.copyWith(fontSize: 13, height: 1.3),
              ),
              const SizedBox(height: 4),
              Text(
                <String>[
                  if (item.size.isNotEmpty) 'Ukuran ${item.size}',
                  '${item.quantity} x ${formatRupiah(item.unitPrice)}',
                ].join(' • '),
                style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
              ),
            ],
          ),
        ),
        const SizedBox(width: 8),
        Text(
          formatRupiah(item.subtotal),
          style: textTheme.titleSmall?.copyWith(fontSize: 13, fontWeight: FontWeight.w600),
        ),
      ],
    );
  }
}

class _CostRow extends StatelessWidget {
  final String label;
  final String value;

  const _CostRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: <Widget>[
        Text(
          label,
          style: textTheme.bodyMedium?.copyWith(color: AppColors.textSecondary),
        ),
        Text(value, style: textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w500)),
      ],
    );
  }
}
