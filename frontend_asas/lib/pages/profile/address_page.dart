import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../app_theme.dart';
import '../../models/user.dart';
import '../../providers/auth_provider.dart';
import '../../widgets/app_button.dart';
import '../../widgets/app_text_field.dart';
import '../../widgets/section_header.dart';
import '../../utils/snackbar.dart';

class AddressPage extends StatefulWidget {
  const AddressPage({super.key});

  @override
  State<AddressPage> createState() => _AddressPageState();
}

class _AddressPageState extends State<AddressPage> {
  late final TextEditingController _phone;
  late final TextEditingController _address;

  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final User? user = context.read<AuthProvider>().user;
    _phone = TextEditingController(text: user?.phone ?? '');
    _address = TextEditingController(text: user?.address ?? '');
  }

  @override
  void dispose() {
    _phone.dispose();
    _address.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    FocusScope.of(context).unfocus();
    setState(() {
      _saving = true;
      _error = null;
    });

    final String? error = await context.read<AuthProvider>().updateProfile(
          phone: _phone.text.trim(),
          address: _address.text.trim(),
        );

    if (!mounted) return;

    if (error != null) {
      setState(() {
        _saving = false;
        _error = error;
      });
      return;
    }

    setState(() => _saving = false);
    showAppSnackBar(context, 'Alamat berhasil disimpan.');
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Alamat')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        children: <Widget>[
          const SectionHeader(title: 'Kontak & Alamat'),
          const SizedBox(height: 8),
          Text(
            'Data ini dipakai untuk mengisi otomatis form checkout.',
            style: textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
          ),
          const SizedBox(height: 16),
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
          AppTextField(
            label: 'Nomor telepon',
            controller: _phone,
            hint: '08xxxxxxxxxx',
            prefixIcon: Icons.phone_outlined,
            keyboardType: TextInputType.phone,
            textInputAction: TextInputAction.next,
            maxLength: 30,
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: 'Alamat lengkap',
            controller: _address,
            hint: 'Jalan, nomor rumah, RT/RW, kelurahan, kota',
            prefixIcon: Icons.location_on_outlined,
            maxLines: 4,
            maxLength: 500,
          ),
          const SizedBox(height: 24),
          AppButton(
            label: 'Simpan',
            loading: _saving,
            onPressed: _save,
          ),
        ],
      ),
    );
  }
}
