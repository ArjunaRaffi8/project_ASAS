import 'package:flutter/material.dart';

import '../../app_theme.dart';
import '../../models/category.dart';
import '../../models/product.dart';
import '../../services/admin_service.dart';
import '../../services/api_client.dart';
import '../../utils/snackbar.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/section_header.dart';

class AdminProductFormPage extends StatefulWidget {
  final Product? product;

  const AdminProductFormPage({super.key, this.product});

  @override
  State<AdminProductFormPage> createState() => _AdminProductFormPageState();
}

class _AdminProductFormPageState extends State<AdminProductFormPage> {
  static const List<_BadgeOption> _badges = <_BadgeOption>[
    _BadgeOption('Tanpa', null),
    _BadgeOption('Baru', 'new'),
    _BadgeOption('Terlaris', 'best'),
    _BadgeOption('Diskon', 'sale'),
  ];

  final AdminService _service = AdminService();

  late final TextEditingController _name;
  late final TextEditingController _description;
  late final TextEditingController _price;
  late final TextEditingController _compareAtPrice;
  late final TextEditingController _stock;
  late final TextEditingController _imageUrl;
  late final TextEditingController _gallery;
  late final TextEditingController _sizes;

  List<Category> _categories = <Category>[];
  bool _categoriesLoading = true;
  String? _categoriesError;
  int? _categoryId;
  String? _badge;
  late bool _isActive;
  late bool _isFeatured;

  bool _saving = false;
  String? _error;

  bool get _isEditing => widget.product != null;

  @override
  void initState() {
    super.initState();
    final Product? product = widget.product;
    _name = TextEditingController(text: product?.name ?? '');
    _description = TextEditingController(text: product?.description ?? '');
    _price = TextEditingController(text: product == null ? '' : '${product.price}');
    _compareAtPrice = TextEditingController(
      text: product?.compareAtPrice == null ? '' : '${product!.compareAtPrice}',
    );
    _stock = TextEditingController(text: product == null ? '' : '${product.stock}');
    _imageUrl = TextEditingController(text: product?.imageUrl ?? '');
    _gallery = TextEditingController(text: product?.gallery.join('\n') ?? '');
    _sizes = TextEditingController(text: product?.sizes.join(', ') ?? '');
    _categoryId = product?.categoryId;
    _badge = product?.badge;
    _isActive = product?.isActive ?? true;
    _isFeatured = product?.isFeatured ?? false;
    _loadCategories();
  }

  @override
  void dispose() {
    _name.dispose();
    _description.dispose();
    _price.dispose();
    _compareAtPrice.dispose();
    _stock.dispose();
    _imageUrl.dispose();
    _gallery.dispose();
    _sizes.dispose();
    super.dispose();
  }

  Category? get _selectedCategory {
    for (final Category category in _categories) {
      if (category.id == _categoryId) return category;
    }
    return null;
  }

  Future<void> _loadCategories() async {
    setState(() {
      _categoriesLoading = true;
      _categoriesError = null;
    });
    try {
      final List<Category> categories = await _service.fetchCategories();
      if (!mounted) return;
      setState(() {
        _categories = categories;
        _categoriesLoading = false;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _categoriesLoading = false;
        _categoriesError = error.message;
      });
    }
  }

  Future<void> _pickCategory() async {
    if (_categoriesLoading) return;
    if (_categories.isEmpty) {
      await _loadCategories();
      return;
    }

    final int? selected = await showModalBottomSheet<int>(
      context: context,
      useSafeArea: true,
      builder: (BuildContext context) {
        return SizedBox(
          height: MediaQuery.of(context).size.height * 0.5,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
                child: Text(
                  'Pilih kategori',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                ),
              ),
              Expanded(
                child: ListView.separated(
                  padding: const EdgeInsets.fromLTRB(8, 0, 8, 16),
                  itemCount: _categories.length,
                  separatorBuilder: (BuildContext context, int index) => const Divider(),
                  itemBuilder: (BuildContext context, int index) {
                    final Category category = _categories[index];
                    final bool selected = category.id == _categoryId;
                    return ListTile(
                      title: Text(
                        category.name,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
                              color: selected ? AppColors.primary : AppColors.textPrimary,
                            ),
                      ),
                      trailing: selected
                          ? const Icon(Icons.check, size: 20, color: AppColors.primary)
                          : null,
                      onTap: () => Navigator.of(context).pop(category.id),
                    );
                  },
                ),
              ),
            ],
          ),
        );
      },
    );

    if (selected != null && mounted) {
      setState(() => _categoryId = selected);
    }
  }

  int? _parseInt(String input) {
    final String digits = input.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.isEmpty) return null;
    return int.tryParse(digits);
  }

  String? _validate() {
    if (_name.text.trim().length < 2) {
      return 'Nama produk minimal 2 karakter.';
    }
    if (_categoryId == null) {
      return 'Pilih kategori produk.';
    }
    if (_description.text.trim().isEmpty) {
      return 'Deskripsi produk wajib diisi.';
    }

    final int? price = _parseInt(_price.text);
    if (price == null || price <= 0) {
      return 'Harga harus lebih dari 0.';
    }

    final String compareText = _compareAtPrice.text.trim();
    if (compareText.isNotEmpty) {
      final int? compare = _parseInt(compareText);
      if (compare == null || compare <= 0) {
        return 'Harga coret tidak valid.';
      }
      if (compare <= price) {
        return 'Harga coret harus lebih besar dari harga.';
      }
    }

    final String stockText = _stock.text.trim();
    if (stockText.isNotEmpty) {
      final int? stock = _parseInt(stockText);
      if (stock == null || stock < 0) {
        return 'Stok tidak valid.';
      }
    }

    return null;
  }

  Future<void> _save() async {
    FocusScope.of(context).unfocus();
    if (_saving) return;

    final String? validationError = _validate();
    if (validationError != null) {
      setState(() => _error = validationError);
      return;
    }

    setState(() {
      _saving = true;
      _error = null;
    });

    final int price = _parseInt(_price.text)!;
    final String compareText = _compareAtPrice.text.trim();
    final int? compareAtPrice = compareText.isEmpty ? null : _parseInt(compareText);
    final String stockText = _stock.text.trim();
    final int stock = stockText.isEmpty ? 0 : _parseInt(stockText)!;

    final List<String> gallery = _gallery.text
        .split('\n')
        .map((String line) => line.trim())
        .where((String line) => line.isNotEmpty)
        .toList();

    final List<String> sizes = _sizes.text
        .split(RegExp(r'[,\n]'))
        .map((String item) => item.trim())
        .where((String item) => item.isNotEmpty)
        .toList();

    final Map<String, dynamic> payload = <String, dynamic>{
      'name': _name.text.trim(),
      'categoryId': _categoryId,
      'description': _description.text.trim(),
      'price': price,
      'compareAtPrice': compareAtPrice,
      'stock': stock,
      'imageUrl': _imageUrl.text.trim(),
      'gallery': gallery,
      'sizes': sizes,
      'badge': _badge,
      'isActive': _isActive,
      'isFeatured': _isFeatured,
    };

    try {
      if (_isEditing) {
        await _service.updateProduct(widget.product!.id, payload);
      } else {
        await _service.createProduct(payload);
      }
      if (!mounted) return;
      showAppSnackBar(
        context,
        _isEditing ? 'Produk diperbarui.' : 'Produk ditambahkan.',
      );
      Navigator.of(context).pop(true);
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _saving = false;
        _error = error.message;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;
    final Category? selectedCategory = _selectedCategory;

    return Scaffold(
      appBar: AppBar(title: Text(_isEditing ? 'Edit Produk' : 'Tambah Produk')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        children: <Widget>[
          if (_error != null) ...<Widget>[
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.errorSoft,
                borderRadius: BorderRadius.circular(AppRadius.md),
              ),
              child: Text(
                _error!,
                style: textTheme.bodySmall?.copyWith(color: AppColors.error),
              ),
            ),
            const SizedBox(height: 16),
          ],
          const SectionHeader(title: 'Informasi Produk'),
          const SizedBox(height: 12),
          AppTextField(
            label: 'Nama produk',
            controller: _name,
            hint: 'Contoh: Sepatu Lari Aero',
            prefixIcon: Icons.label_outline,
            textInputAction: TextInputAction.next,
            maxLength: 180,
          ),
          const SizedBox(height: 16),
          Text(
            'Kategori',
            style: textTheme.titleSmall?.copyWith(fontSize: 13, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 8),
          InkWell(
            onTap: _pickCategory,
            borderRadius: BorderRadius.circular(AppRadius.md),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
              decoration: BoxDecoration(
                color: AppColors.card,
                borderRadius: BorderRadius.circular(AppRadius.md),
                border: Border.all(color: AppColors.divider),
              ),
              child: Row(
                children: <Widget>[
                  const Icon(Icons.category_outlined, size: 20, color: AppColors.textSecondary),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      selectedCategory?.name ??
                          (_categoriesLoading
                              ? 'Memuat kategori...'
                              : _categories.isEmpty
                                  ? 'Belum ada kategori'
                                  : 'Pilih kategori'),
                      style: textTheme.bodyMedium?.copyWith(
                        color: selectedCategory == null
                            ? AppColors.textSecondary
                            : AppColors.textPrimary,
                      ),
                    ),
                  ),
                  const Icon(Icons.expand_more, size: 20, color: AppColors.textSecondary),
                ],
              ),
            ),
          ),
          if (_categoriesError != null) ...<Widget>[
            const SizedBox(height: 6),
            Text(
              _categoriesError!,
              style: textTheme.bodySmall?.copyWith(color: AppColors.error),
            ),
          ],
          const SizedBox(height: 16),
          AppTextField(
            label: 'Deskripsi',
            controller: _description,
            hint: 'Jelaskan bahan, keunggulan, dan detail produk',
            maxLines: 5,
            maxLength: 5000,
          ),
          const SizedBox(height: 24),
          const SectionHeader(title: 'Harga & Stok'),
          const SizedBox(height: 12),
          AppTextField(
            label: 'Harga (Rp)',
            controller: _price,
            hint: 'Contoh: 350000',
            prefixIcon: Icons.payments_outlined,
            keyboardType: TextInputType.number,
            textInputAction: TextInputAction.next,
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'Harga coret (opsional)',
            controller: _compareAtPrice,
            hint: 'Harga sebelum diskon',
            prefixIcon: Icons.local_offer_outlined,
            keyboardType: TextInputType.number,
            textInputAction: TextInputAction.next,
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'Stok',
            controller: _stock,
            hint: 'Jumlah stok tersedia',
            prefixIcon: Icons.inventory_2_outlined,
            keyboardType: TextInputType.number,
            textInputAction: TextInputAction.next,
          ),
          const SizedBox(height: 24),
          const SectionHeader(title: 'Media'),
          const SizedBox(height: 12),
          AppTextField(
            label: 'URL gambar utama',
            controller: _imageUrl,
            hint: 'https://...',
            prefixIcon: Icons.image_outlined,
            helperText: 'Isi dengan tautan gambar. Belum tersedia unggah berkas.',
            textInputAction: TextInputAction.next,
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'Galeri (opsional)',
            controller: _gallery,
            hint: 'Satu URL gambar per baris',
            maxLines: 3,
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'Ukuran (opsional)',
            controller: _sizes,
            hint: 'Contoh: 39, 40, 41, 42',
            helperText: 'Pisahkan antar ukuran dengan koma.',
          ),
          const SizedBox(height: 24),
          const SectionHeader(title: 'Label & Pengaturan'),
          const SizedBox(height: 12),
          Text(
            'Label produk',
            style: textTheme.titleSmall?.copyWith(fontSize: 13, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: <Widget>[
              for (final _BadgeOption option in _badges)
                ChoiceChip(
                  label: Text(option.label),
                  selected: _badge == option.value,
                  onSelected: (bool selected) {
                    if (selected) setState(() => _badge = option.value);
                  },
                ),
            ],
          ),
          const SizedBox(height: 16),
          Container(
            decoration: BoxDecoration(
              color: AppColors.card,
              borderRadius: BorderRadius.circular(AppRadius.lg),
              border: Border.all(color: AppColors.divider),
            ),
            clipBehavior: Clip.antiAlias,
            child: Column(
              children: <Widget>[
                SwitchListTile(
                  value: _isActive,
                  onChanged: (bool value) => setState(() => _isActive = value),
                  title: const Text('Aktif'),
                  subtitle: const Text('Tampilkan produk di toko'),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16),
                ),
                const Divider(),
                SwitchListTile(
                  value: _isFeatured,
                  onChanged: (bool value) => setState(() => _isFeatured = value),
                  title: const Text('Unggulan'),
                  subtitle: const Text('Tampilkan pada bagian produk pilihan'),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16),
                ),
              ],
            ),
          ),
        ],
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
            child: AppButton(
              label: _isEditing ? 'Perbarui Produk' : 'Simpan Produk',
              loading: _saving,
              onPressed: _save,
            ),
          ),
        ),
      ),
    );
  }
}

class _BadgeOption {
  final String label;
  final String? value;

  const _BadgeOption(this.label, this.value);
}
