import 'package:flutter/material.dart';

import '../../app_theme.dart';
import '../../models/category.dart';
import '../../services/admin_service.dart';
import '../../services/api_client.dart';
import '../../utils/snackbar.dart';
import '../../widgets/badge_pill.dart';
import '../../widgets/empty_state.dart';
import 'admin_category_form_page.dart';

enum _CategoryAction { edit, toggleActive }

class AdminCategoriesPage extends StatefulWidget {
  const AdminCategoriesPage({super.key});

  @override
  State<AdminCategoriesPage> createState() => _AdminCategoriesPageState();
}

class _AdminCategoriesPageState extends State<AdminCategoriesPage> {
  final AdminService _service = AdminService();

  List<Category> _categories = <Category>[];
  bool _loading = true;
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
      final List<Category> categories = await _service.fetchCategories();
      if (!mounted) return;
      setState(() {
        _categories = categories;
        _loading = false;
        _error = null;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = error.message;
      });
      if (silent && _categories.isNotEmpty) {
        showAppSnackBar(context, error.message, isError: true);
      }
    }
  }

  void _replace(Category updated) {
    setState(() {
      _categories = _categories
          .map((Category category) => category.id == updated.id ? updated : category)
          .toList();
    });
  }

  Future<void> _openForm([Category? category]) async {
    final bool? changed = await Navigator.of(context).push<bool>(
      MaterialPageRoute<bool>(
        builder: (BuildContext context) => AdminCategoryFormPage(category: category),
      ),
    );
    if (changed == true && mounted) _load(silent: true);
  }

  Future<void> _toggleActive(Category category) async {
    if (category.isActive) {
      final bool? confirmed = await showDialog<bool>(
        context: context,
        builder: (BuildContext context) {
          return AlertDialog(
            title: const Text('Nonaktifkan kategori?'),
            content: Text(
              '"${category.name}" tidak akan tampil di toko. Kamu bisa mengaktifkannya kembali nanti.',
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
      final Category updated = category.isActive
          ? await _service.deleteCategory(category.id)
          : await _service.updateCategory(category.id, <String, dynamic>{'isActive': true});
      if (!mounted) return;
      _replace(updated);
      showAppSnackBar(
        context,
        category.isActive ? 'Kategori dinonaktifkan.' : 'Kategori diaktifkan.',
      );
    } on ApiException catch (error) {
      if (!mounted) return;
      showAppSnackBar(context, error.message, isError: true);
    }
  }

  void _onAction(Category category, _CategoryAction action) {
    switch (action) {
      case _CategoryAction.edit:
        _openForm(category);
        break;
      case _CategoryAction.toggleActive:
        _toggleActive(category);
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Kelola Kategori'),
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
        label: const Text('Kategori'),
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_loading && _categories.isEmpty) {
      return const Center(child: CircularProgressIndicator(strokeWidth: 2));
    }

    if (_error != null && _categories.isEmpty) {
      return EmptyState(
        icon: Icons.cloud_off_outlined,
        title: 'Gagal memuat kategori',
        message: _error!,
        actionLabel: 'Coba lagi',
        onAction: () => _load(),
      );
    }

    if (_categories.isEmpty) {
      return EmptyState(
        icon: Icons.category_outlined,
        title: 'Belum ada kategori',
        message: 'Tambahkan kategori agar produk lebih mudah ditemukan.',
        actionLabel: 'Tambah Kategori',
        onAction: () => _openForm(),
      );
    }

    return RefreshIndicator(
      onRefresh: () => _load(silent: true),
      color: AppColors.primary,
      backgroundColor: AppColors.card,
      child: ListView.separated(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 96),
        itemCount: _categories.length,
        separatorBuilder: (BuildContext context, int index) => const SizedBox(height: 12),
        itemBuilder: (BuildContext context, int index) {
          final Category category = _categories[index];
          return _AdminCategoryCard(
            category: category,
            onTap: () => _openForm(category),
            onAction: (_CategoryAction action) => _onAction(category, action),
          );
        },
      ),
    );
  }
}

class _AdminCategoryCard extends StatelessWidget {
  final Category category;
  final VoidCallback onTap;
  final void Function(_CategoryAction action) onAction;

  const _AdminCategoryCard({
    required this.category,
    required this.onTap,
    required this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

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
          padding: const EdgeInsets.fromLTRB(14, 12, 4, 12),
          child: Row(
            children: <Widget>[
              Container(
                width: 44,
                height: 44,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: AppColors.primarySoft,
                  borderRadius: BorderRadius.circular(AppRadius.sm),
                ),
                child: const Icon(Icons.category_outlined, size: 22, color: AppColors.primary),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      category.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.titleSmall?.copyWith(fontSize: 14),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '/${category.slug} • ${category.productCount} produk',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                    ),
                  ],
                ),
              ),
              if (!category.isActive) ...<Widget>[
                const BadgePill(label: 'Nonaktif', tone: BadgeTone.neutral),
                const SizedBox(width: 4),
              ],
              PopupMenuButton<_CategoryAction>(
                tooltip: 'Aksi kategori',
                onSelected: onAction,
                icon: const Icon(Icons.more_vert, size: 20),
                itemBuilder: (BuildContext context) {
                  return <PopupMenuEntry<_CategoryAction>>[
                    const PopupMenuItem<_CategoryAction>(
                      value: _CategoryAction.edit,
                      child: _MenuRow(icon: Icons.edit_outlined, label: 'Edit'),
                    ),
                    PopupMenuItem<_CategoryAction>(
                      value: _CategoryAction.toggleActive,
                      child: _MenuRow(
                        icon: category.isActive
                            ? Icons.visibility_off_outlined
                            : Icons.visibility_outlined,
                        label: category.isActive ? 'Nonaktifkan' : 'Aktifkan',
                        danger: category.isActive,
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
    return Row(
      children: <Widget>[
        Icon(icon, size: 18, color: danger ? AppColors.error : AppColors.textSecondary),
        const SizedBox(width: 10),
        Text(
          label,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: danger ? AppColors.error : AppColors.textPrimary,
              ),
        ),
      ],
    );
  }
}
