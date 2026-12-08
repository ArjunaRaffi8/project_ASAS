import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../app_theme.dart';
import '../../models/category.dart';
import '../../models/product.dart';
import '../../providers/cart_provider.dart';
import '../../services/api_client.dart';
import '../../services/store_service.dart';
import '../../utils/snackbar.dart';
import '../../widgets/app_button.dart';
import '../../widgets/brand_logo.dart';
import '../../widgets/cart_icon_button.dart';
import '../../widgets/empty_state.dart';
import '../../widgets/product_card.dart';
import '../../widgets/section_header.dart';
import '../product/product_detail_page.dart';

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  final StoreService _service = StoreService();
  final TextEditingController _searchController = TextEditingController();
  final ScrollController _scrollController = ScrollController();

  Timer? _debounce;
  List<Category> _categories = <Category>[];
  List<Product> _products = <Product>[];
  ProductPage? _productPage;
  String? _selectedCategory;
  String _search = '';
  bool _loading = true;
  bool _loadingMore = false;
  String? _error;
  int _requestId = 0;

  bool get _isFiltering => _search.isNotEmpty || _selectedCategory != null;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
    _loadCategories();
    _load(reset: true);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        context.read<CartProvider>().load(silent: true);
      }
    });
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (!_scrollController.hasClients) return;
    final ScrollPosition position = _scrollController.position;
    if (position.pixels < position.maxScrollExtent - 320) return;

    final ProductPage? page = _productPage;
    if (page != null && page.hasMore && !_loadingMore && !_loading) {
      _load(reset: false);
    }
  }

  Future<void> _loadCategories() async {
    try {
      final List<Category> categories = await _service.fetchCategories();
      if (!mounted) return;
      setState(() => _categories = categories);
    } on ApiException {
      // Kategori bersifat pelengkap; produk tetap ditampilkan.
    }
  }

  Future<void> _load({required bool reset}) async {
    if (!reset && _loadingMore) return;

    final int requestId = ++_requestId;
    if (reset) {
      setState(() {
        _loading = true;
        _error = null;
      });
    } else {
      setState(() => _loadingMore = true);
    }

    final int nextPage = reset ? 1 : ((_productPage?.page ?? 1) + 1);

    try {
      final ProductPage result = await _service.fetchProducts(
        search: _search.isEmpty ? null : _search,
        category: _selectedCategory,
        page: nextPage,
        limit: 20,
      );

      if (!mounted || requestId != _requestId) return;

      setState(() {
        _productPage = result;
        _products = reset ? result.items : <Product>[..._products, ...result.items];
        _error = null;
        _loading = false;
        _loadingMore = false;
      });
    } on ApiException catch (error) {
      if (!mounted || requestId != _requestId) return;

      setState(() {
        _error = error.message;
        _loading = false;
        _loadingMore = false;
      });

      if (_products.isNotEmpty) {
        showAppSnackBar(context, error.message, isError: true);
      }
    }
  }

  Future<void> _refresh() async {
    await Future.wait<void>(<Future<void>>[
      _load(reset: true),
      _loadCategories(),
    ]);
  }

  void _onSearchChanged(String value) {
    setState(() {});
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 450), () {
      final String trimmed = value.trim();
      if (trimmed == _search) return;
      _search = trimmed;
      _load(reset: true);
    });
  }

  void _submitSearch(String value) {
    _debounce?.cancel();
    final String trimmed = value.trim();
    if (trimmed == _search) return;
    setState(() => _search = trimmed);
    _load(reset: true);
  }

  void _clearSearch() {
    _debounce?.cancel();
    _searchController.clear();
    setState(() => _search = '');
    _load(reset: true);
  }

  void _selectCategory(String? slug) {
    if (_selectedCategory == slug) return;
    setState(() => _selectedCategory = slug);
    _load(reset: true);
  }

  void _resetFilters() {
    _debounce?.cancel();
    _searchController.clear();
    setState(() {
      _search = '';
      _selectedCategory = null;
    });
    _load(reset: true);
  }

  void _openProduct(Product product) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (BuildContext context) => ProductDetailPage(product: product)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;
    final int itemCount = _loading ? 6 : _products.length;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 16,
        title: const BrandLogo(),
        actions: <Widget>[
          const CartIconButton(),
          const SizedBox(width: 4),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _refresh,
        color: AppColors.primary,
        backgroundColor: AppColors.card,
        child: CustomScrollView(
          controller: _scrollController,
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: <Widget>[
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
              sliver: SliverToBoxAdapter(
                child: TextField(
                  controller: _searchController,
                  textInputAction: TextInputAction.search,
                  onChanged: _onSearchChanged,
                  onSubmitted: _submitSearch,
                  style: textTheme.bodyMedium,
                  decoration: InputDecoration(
                    hintText: 'Cari sepatu, jam, nutrisi',
                    prefixIcon: const Icon(Icons.search, size: 20),
                    suffixIcon: _searchController.text.isEmpty
                        ? null
                        : IconButton(
                            tooltip: 'Hapus pencarian',
                            onPressed: _clearSearch,
                            icon: const Icon(Icons.close, size: 18),
                          ),
                  ),
                ),
              ),
            ),
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.fromLTRB(16, 16, 16, 0),
                child: _ShippingBanner(),
              ),
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.only(top: 20),
                child: SizedBox(
                  height: 40,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    children: <Widget>[
                      _CategoryChip(
                        label: 'Semua',
                        selected: _selectedCategory == null,
                        onTap: () => _selectCategory(null),
                      ),
                      for (final Category category in _categories)
                        Padding(
                          padding: const EdgeInsets.only(left: 8),
                          child: _CategoryChip(
                            label: category.name,
                            selected: _selectedCategory == category.slug,
                            onTap: () => _selectCategory(category.slug),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 24, 16, 12),
              sliver: SliverToBoxAdapter(
                child: SectionHeader(
                  title: _isFiltering ? 'Hasil Pencarian' : 'Semua Produk',
                  subtitle: !_loading && _productPage != null ? '${_productPage!.total} produk' : null,
                ),
              ),
            ),
            if (_loading)
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
                sliver: SliverGrid(
                  gridDelegate: _gridDelegate(context),
                  delegate: SliverChildBuilderDelegate(
                    (BuildContext context, int index) => const _ProductSkeletonCard(),
                    childCount: itemCount,
                  ),
                ),
              )
            else if (_error != null && _products.isEmpty)
              SliverFillRemaining(
                hasScrollBody: false,
                child: _ErrorView(message: _error!, onRetry: () => _load(reset: true)),
              )
            else if (_products.isEmpty)
              SliverFillRemaining(
                hasScrollBody: false,
                child: EmptyState(
                  icon: Icons.search_off_outlined,
                  title: _isFiltering ? 'Produk tidak ditemukan' : 'Belum ada produk',
                  message: _isFiltering
                      ? 'Coba kata kunci atau kategori lain.'
                      : 'Produk akan segera hadir di toko.',
                  actionLabel: _isFiltering ? 'Reset filter' : null,
                  onAction: _isFiltering ? _resetFilters : null,
                ),
              )
            else
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
                sliver: SliverGrid(
                  gridDelegate: _gridDelegate(context),
                  delegate: SliverChildBuilderDelegate(
                    (BuildContext context, int index) {
                      final Product product = _products[index];
                      return ProductCard(product: product, onTap: () => _openProduct(product));
                    },
                    childCount: _products.length,
                  ),
                ),
              ),
            if (_loadingMore)
              const SliverToBoxAdapter(
                child: Padding(
                  padding: EdgeInsets.only(bottom: 24),
                  child: Center(
                    child: SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  SliverGridDelegateWithFixedCrossAxisCount _gridDelegate(BuildContext context) {
    final double width = MediaQuery.sizeOf(context).width;
    final double itemWidth = (width - 16 * 2 - 12) / 2;
    return SliverGridDelegateWithFixedCrossAxisCount(
      crossAxisCount: 2,
      mainAxisSpacing: 12,
      crossAxisSpacing: 12,
      mainAxisExtent: itemWidth + 120,
    );
  }
}

class _ShippingBanner extends StatelessWidget {
  const _ShippingBanner();

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      child: Row(
        children: <Widget>[
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: AppColors.primarySoft,
              borderRadius: BorderRadius.circular(AppRadius.md),
            ),
            child: const Icon(Icons.local_shipping_outlined, size: 20, color: AppColors.primary),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  'Gratis ongkir',
                  style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 2),
                Text(
                  'Untuk pesanan di atas Rp500.000',
                  style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _CategoryChip extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _CategoryChip({required this.label, required this.selected, required this.onTap});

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

class _ProductSkeletonCard extends StatelessWidget {
  const _ProductSkeletonCard();

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.divider),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          const AspectRatio(
            aspectRatio: 1,
            child: ColoredBox(color: AppColors.skeleton),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Container(
                  height: 12,
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: AppColors.skeleton,
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
                const SizedBox(height: 8),
                Container(
                  height: 12,
                  width: 88,
                  decoration: BoxDecoration(
                    color: AppColors.skeleton,
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
                const SizedBox(height: 12),
                Container(
                  height: 14,
                  width: 64,
                  decoration: BoxDecoration(
                    color: AppColors.skeleton,
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ErrorView extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const _ErrorView({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 40),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            const Icon(Icons.cloud_off_outlined, size: 40, color: AppColors.textSecondary),
            const SizedBox(height: 16),
            Text('Gagal memuat produk', style: textTheme.titleMedium),
            const SizedBox(height: 8),
            Text(
              message,
              textAlign: TextAlign.center,
              style: textTheme.bodyMedium?.copyWith(color: AppColors.textSecondary),
            ),
            const SizedBox(height: 24),
            AppButton(
              label: 'Coba lagi',
              expanded: false,
              padding: const EdgeInsets.symmetric(horizontal: 24),
              onPressed: onRetry,
            ),
          ],
        ),
      ),
    );
  }
}
