import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../app_theme.dart';
import '../../models/cart_item.dart';
import '../../models/order.dart';
import '../../providers/auth_provider.dart';
import '../../providers/cart_provider.dart';
import '../../services/api_client.dart';
import '../../services/store_service.dart';
import '../../utils/formatters.dart';
import '../../utils/snackbar.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_network_image.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/empty_state.dart';
import '../../widgets/section_header.dart';
import '../orders/order_detail_page.dart';

class CheckoutPage extends StatefulWidget {
  const CheckoutPage({super.key});

  @override
  State<CheckoutPage> createState() => _CheckoutPageState();
}

class _CheckoutPageState extends State<CheckoutPage> {
  final StoreService _service = StoreService();
  final GlobalKey<FormState> _formKey = GlobalKey<FormState>();

  late final TextEditingController _recipient;
  late final TextEditingController _phone;
  late final TextEditingController _address;
  final TextEditingController _city = TextEditingController();
  final TextEditingController _province = TextEditingController();
  final TextEditingController _postalCode = TextEditingController();
  final TextEditingController _note = TextEditingController();

  bool _loading = false;

  static final RegExp _phonePattern = RegExp(r'^[0-9+\-() ]{8,30}$');
  static final RegExp _postalPattern = RegExp(r'^\d{5}$');

  @override
  void initState() {
    super.initState();
    final user = context.read<AuthProvider>().user;
    _recipient = TextEditingController(text: user?.displayName ?? '');
    _phone = TextEditingController(text: user?.phone ?? '');
    _address = TextEditingController(text: user?.address ?? '');
  }

  @override
  void dispose() {
    _recipient.dispose();
    _phone.dispose();
    _address.dispose();
    _city.dispose();
    _province.dispose();
    _postalCode.dispose();
    _note.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (!(_formKey.currentState?.validate() ?? false)) return;

    final CartProvider cartProvider = context.read<CartProvider>();
    final cart = cartProvider.cart;
    if (cart == null || cart.selectedItems.isEmpty) {
      showAppSnackBar(context, 'Tidak ada produk yang dipilih.', isError: true);
      return;
    }

    setState(() => _loading = true);

    try {
      final Order order = await _service.checkout(
        recipientName: _recipient.text.trim(),
        phone: _phone.text.trim(),
        addressLine: _address.text.trim(),
        city: _city.text.trim(),
        province: _province.text.trim(),
        postalCode: _postalCode.text.trim(),
        note: _note.text.trim().isEmpty ? null : _note.text.trim(),
      );

      await cartProvider.load(silent: true);
      if (!mounted) return;

      setState(() => _loading = false);
      Navigator.of(context).pushReplacement(
        MaterialPageRoute<void>(
          builder: (BuildContext context) => OrderDetailPage(order: order, justCreated: true),
        ),
      );
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _loading = false);
      showAppSnackBar(context, error.message, isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final CartProvider provider = context.watch<CartProvider>();
    final cart = provider.cart;

    return Scaffold(
      appBar: AppBar(title: const Text('Checkout')),
      body: cart == null
          ? const Center(child: CircularProgressIndicator(strokeWidth: 2))
          : cart.selectedItems.isEmpty
              ? EmptyState(
                  icon: Icons.shopping_bag_outlined,
                  title: 'Belum ada produk dipilih',
                  message: 'Pilih produk di keranjang untuk melanjutkan checkout.',
                  actionLabel: 'Kembali',
                  onAction: () => Navigator.of(context).pop(),
                )
              : _buildForm(cart),
      bottomNavigationBar: (cart != null && cart.selectedItems.isNotEmpty) ? _buildBottomBar(cart) : null,
    );
  }

  Widget _buildForm(CartView cart) {
    return Form(
      key: _formKey,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        children: <Widget>[
          const SectionHeader(title: 'Alamat Pengiriman'),
          const SizedBox(height: 12),
          AppTextField(
            label: 'Nama penerima',
            controller: _recipient,
            hint: 'Nama lengkap penerima',
            prefixIcon: Icons.person_outline,
            textInputAction: TextInputAction.next,
            validator: (String? value) {
              if (value == null || value.trim().length < 2) {
                return 'Nama penerima minimal 2 karakter.';
              }
              return null;
            },
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'Nomor telepon',
            controller: _phone,
            hint: '08xxxxxxxxxx',
            prefixIcon: Icons.phone_outlined,
            keyboardType: TextInputType.phone,
            textInputAction: TextInputAction.next,
            validator: (String? value) {
              final String text = value?.trim() ?? '';
              if (text.isEmpty) return 'Nomor telepon wajib diisi.';
              if (!_phonePattern.hasMatch(text)) return 'Nomor telepon belum valid.';
              return null;
            },
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'Alamat lengkap',
            controller: _address,
            hint: 'Jalan, nomor rumah, RT/RW, kelurahan',
            prefixIcon: Icons.location_on_outlined,
            maxLines: 2,
            textInputAction: TextInputAction.next,
            validator: (String? value) {
              if (value == null || value.trim().length < 5) {
                return 'Alamat minimal 5 karakter.';
              }
              return null;
            },
          ),
          const SizedBox(height: 16),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Expanded(
                child: AppTextField(
                  label: 'Kota',
                  controller: _city,
                  hint: 'Kota',
                  textInputAction: TextInputAction.next,
                  validator: (String? value) {
                    if (value == null || value.trim().length < 2) {
                      return 'Kota wajib diisi.';
                    }
                    return null;
                  },
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: AppTextField(
                  label: 'Provinsi',
                  controller: _province,
                  hint: 'Provinsi',
                  textInputAction: TextInputAction.next,
                  validator: (String? value) {
                    if (value == null || value.trim().length < 2) {
                      return 'Provinsi wajib diisi.';
                    }
                    return null;
                  },
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'Kode pos',
            controller: _postalCode,
            hint: '5 digit',
            keyboardType: TextInputType.number,
            maxLength: 5,
            textInputAction: TextInputAction.next,
            validator: (String? value) {
              final String text = value?.trim() ?? '';
              if (!_postalPattern.hasMatch(text)) return 'Kode pos harus 5 digit angka.';
              return null;
            },
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'Catatan (opsional)',
            controller: _note,
            hint: 'Contoh: kirim setelah jam 15.00',
            maxLines: 2,
            maxLength: 500,
          ),
          const SizedBox(height: 24),
          const SectionHeader(title: 'Ringkasan Pesanan'),
          const SizedBox(height: 12),
          _SummaryCard(items: cart.selectedItems),
          const SizedBox(height: 24),
          const SectionHeader(title: 'Rincian Biaya'),
          const SizedBox(height: 12),
          _CostCard(cart: cart),
          const SizedBox(height: 16),
          const _QrisNote(),
        ],
      ),
    );
  }

  Widget _buildBottomBar(CartView cart) {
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
                    'Total bayar',
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: AppColors.textSecondary,
                        ),
                  ),
                  Text(
                    formatRupiah(cart.summary.total),
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              AppButton(
                label: 'Bayar',
                loading: _loading,
                onPressed: _submit,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SummaryCard extends StatelessWidget {
  final List<CartItem> items;

  const _SummaryCard({required this.items});

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        children: <Widget>[
          for (int index = 0; index < items.length; index++) ...<Widget>[
            if (index > 0) const Padding(
              padding: EdgeInsets.symmetric(vertical: 10),
              child: Divider(),
            ),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                SizedBox(
                  width: 48,
                  height: 48,
                  child: AppNetworkImage(
                    url: items[index].imageUrl,
                    borderRadius: BorderRadius.circular(AppRadius.sm),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        items[index].name,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.titleSmall?.copyWith(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          height: 1.3,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        <String>[
                          if (items[index].size.isNotEmpty) 'Ukuran ${items[index].size}',
                          '${items[index].quantity} x ${formatRupiah(items[index].price)}',
                        ].join(' • '),
                        style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  formatRupiah(items[index].lineTotal),
                  style: textTheme.titleSmall?.copyWith(fontSize: 13, fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

class _CostCard extends StatelessWidget {
  final CartView cart;

  const _CostCard({required this.cart});

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        children: <Widget>[
          _row(context, 'Subtotal produk', formatRupiah(cart.summary.subtotal)),
          const SizedBox(height: 10),
          _row(
            context,
            'Ongkos kirim',
            cart.summary.shipping == 0 ? 'Gratis' : formatRupiah(cart.summary.shipping),
          ),
          const SizedBox(height: 12),
          const Divider(),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: <Widget>[
              Text('Total', style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600)),
              Text(
                formatRupiah(cart.summary.total),
                style: textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
              ),
            ],
          ),
          if (cart.summary.freeShippingRemaining > 0) ...<Widget>[
            const SizedBox(height: 10),
            Text(
              'Tambah belanja ${formatRupiah(cart.summary.freeShippingRemaining)} lagi untuk gratis ongkir.',
              style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
            ),
          ],
        ],
      ),
    );
  }

  Widget _row(BuildContext context, String label, String value) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: <Widget>[
        Text(
          label,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: AppColors.textSecondary),
        ),
        Text(
          value,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w500),
        ),
      ],
    );
  }
}

class _QrisNote extends StatelessWidget {
  const _QrisNote();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.primarySoft,
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          const Icon(Icons.qr_code_2_outlined, size: 20, color: AppColors.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'Pembayaran menggunakan QRIS. Kode QR akan muncul setelah pesanan dibuat.',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppColors.primary,
                    height: 1.4,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}
