import 'package:flutter/material.dart';

import '../../app_theme.dart';
import '../../widgets/section_header.dart';

class HelpPage extends StatelessWidget {
  const HelpPage({super.key});

  static const List<_Faq> _faqs = <_Faq>[
    _Faq(
      question: 'Bagaimana cara memesan produk?',
      answer:
          'Pilih produk di beranda, tentukan ukuran dan jumlah, lalu tambahkan ke keranjang. Setelah itu buka keranjang, pilih produk yang ingin dibeli, dan lanjutkan ke checkout.',
    ),
    _Faq(
      question: 'Metode pembayaran apa yang tersedia?',
      answer:
          'Saat ini pembayaran dilakukan melalui QRIS. Kode QR akan muncul di halaman detail pesanan setelah pesanan dibuat. Pindai kode tersebut menggunakan aplikasi pembayaran favoritmu.',
    ),
    _Faq(
      question: 'Berapa lama pesanan diproses?',
      answer:
          'Pesanan diproses setelah pembayaran terkonfirmasi. Kamu dapat memantau status pesanan kapan saja melalui menu Pesanan.',
    ),
    _Faq(
      question: 'Bagaimana cara membatalkan pesanan?',
      answer:
          'Pesanan yang belum dibayar dapat dibatalkan melalui menu Pesanan. Buka pesanan lalu tekan tombol Batalkan. Stok produk akan dikembalikan otomatis.',
    ),
    _Faq(
      question: 'Bagaimana cara mengubah alamat pengiriman?',
      answer:
          'Buka menu Profil lalu pilih Alamat. Alamat yang tersimpan akan otomatis mengisi form checkout berikutnya.',
    ),
    _Faq(
      question: 'Butuh bantuan lain?',
      answer:
          'Silakan hubungi admin toko melalui kontak yang tertera pada informasi toko. Tim kami akan membantu proses pemesananmu.',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final TextTheme textTheme = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Bantuan')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        children: <Widget>[
          const SectionHeader(title: 'Pertanyaan Umum'),
          const SizedBox(height: 12),
          Container(
            decoration: BoxDecoration(
              color: AppColors.card,
              borderRadius: BorderRadius.circular(AppRadius.lg),
              border: Border.all(color: AppColors.divider),
            ),
            clipBehavior: Clip.antiAlias,
            child: Column(
              children: <Widget>[
                for (int index = 0; index < _faqs.length; index++) ...<Widget>[
                  if (index > 0) const Divider(),
                  Theme(
                    data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
                    child: ExpansionTile(
                      tilePadding: const EdgeInsets.symmetric(horizontal: 16),
                      childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                      iconColor: AppColors.primary,
                      collapsedIconColor: AppColors.textSecondary,
                      expandedCrossAxisAlignment: CrossAxisAlignment.start,
                      title: Text(
                        _faqs[index].question,
                        style: textTheme.titleSmall?.copyWith(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      children: <Widget>[
                        Text(
                          _faqs[index].answer,
                          style: textTheme.bodySmall?.copyWith(
                            color: AppColors.textSecondary,
                            height: 1.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Faq {
  final String question;
  final String answer;

  const _Faq({required this.question, required this.answer});
}
