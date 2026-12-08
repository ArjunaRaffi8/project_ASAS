import 'package:flutter/material.dart';

import '../../app_theme.dart';
import '../../models/category.dart';
import '../../services/admin_service.dart';
import '../../services/api_client.dart';
import '../../utils/snackbar.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/section_header.dart';

class AdminCategoryFormPage extends StatefulWidget {
  final Category? category;

  const AdminCategoryFormPage({super.key, this.category});

  @override
  State<AdminCategoryFormPage> createState() => _AdminCategoryFormPageState();
}

class _AdminCategoryFormPageState extends State<AdminCategoryFormPage> {
  final AdminService _service = AdminService();

  late final TextEditingController _name;
  late final TextEditingController _slug;
  late final TextEditingController _description;
  late final TextEditingController _imageUrl;

  late bool _isActive;
  bool _saving = false;
  String? _error;

  bool get _isEditing => widget.category != null;

  @override
  void initState() {
    super.initState();
    final Category? category = widget.category;
    _name = TextEditingController(text: category?.name ?? '');
    _slug = TextEditingController(text: category?.slug ?? '');
    _description = TextEditingController(text: category?.description ?? '');
    _imageUrl = TextEditingController(text: category?.imageUrl ?? '');
    _isActive = category?.isActive ?? true;
  }

  @override
  void dispose() {
    _name.dispose();
    _slug.dispose();
    _description.dispose();
    _imageUrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    FocusScope.of(context).unfocus();
    if (_saving) return;

    if (_name.text.trim().length < 2) {
      setState(() => _error = 'Nama kategori minimal 2 karakter.');
      return;
    }

    setState(() {
      _saving = true;
      _error = null;
    });

    final String slug = _slug.text.trim();
    final String description = _description.text.trim();
    final String imageUrl = _imageUrl.text.trim();

    final Map<String, dynamic> payload = <String, dynamic>{
      'name': _name.text.trim(),
      if (slug.isNotEmpty) 'slug': slug,
      'description': description.isEmpty ? null : description,
      'imageUrl': imageUrl.isEmpty ? null : imageUrl,
      'isActive': _isActive,
    };

    try {
      if (_isEditing) {
        await _service.updateCategory(widget.category!.id, payload);
      } else {
        await _service.createCategory(payload);
      }
      if (!mounted) return;
      showAppSnackBar(
        context,
        _isEditing ? 'Kategori diperbarui.' : 'Kategori ditambahkan.',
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
    return Scaffold(
      appBar: AppBar(title: Text(_isEditing ? 'Edit Kategori' : 'Tambah Kategori')),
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
                style: Theme.of(context).textTheme.bodySmall?.copyWith(color: AppColors.error),
              ),
            ),
            const SizedBox(height: 16),
          ],
          const SectionHeader(title: 'Informasi Kategori'),
          const SizedBox(height: 12),
          AppTextField(
            label: 'Nama kategori',
            controller: _name,
            hint: 'Contoh: Sepatu Lari',
            prefixIcon: Icons.category_outlined,
            textInputAction: TextInputAction.next,
            maxLength: 100,
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'Slug (opsional)',
            controller: _slug,
            hint: 'Dibuat otomatis dari nama bila kosong',
            prefixIcon: Icons.link,
            helperText: 'Dipakai pada URL dan filter kategori.',
            textInputAction: TextInputAction.next,
            maxLength: 100,
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'Deskripsi (opsional)',
            controller: _description,
            hint: 'Deskripsi singkat kategori',
            maxLines: 3,
            maxLength: 1000,
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'URL gambar (opsional)',
            controller: _imageUrl,
            hint: 'https://...',
            prefixIcon: Icons.image_outlined,
            helperText: 'Isi dengan tautan gambar kategori.',
            maxLength: 2000,
          ),
          const SizedBox(height: 24),
          Container(
            decoration: BoxDecoration(
              color: AppColors.card,
              borderRadius: BorderRadius.circular(AppRadius.lg),
              border: Border.all(color: AppColors.divider),
            ),
            clipBehavior: Clip.antiAlias,
            child: SwitchListTile(
              value: _isActive,
              onChanged: (bool value) => setState(() => _isActive = value),
              title: const Text('Aktif'),
              subtitle: const Text('Tampilkan kategori di toko'),
              contentPadding: const EdgeInsets.symmetric(horizontal: 16),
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
              label: _isEditing ? 'Perbarui Kategori' : 'Simpan Kategori',
              loading: _saving,
              onPressed: _save,
            ),
          ),
        ),
      ),
    );
  }
}
