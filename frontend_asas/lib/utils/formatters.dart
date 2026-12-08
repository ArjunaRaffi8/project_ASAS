const List<String> _bulanSingkat = <String>[
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const List<String> _bulanPanjang = <String>[
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

String formatRupiah(num value) {
  final int rounded = value.round();
  final bool negative = rounded < 0;
  final String digits = rounded.abs().toString();
  final StringBuffer buffer = StringBuffer();

  for (int index = 0; index < digits.length; index++) {
    if (index > 0 && (digits.length - index) % 3 == 0) {
      buffer.write('.');
    }
    buffer.write(digits[index]);
  }

  return '${negative ? '-' : ''}Rp${buffer.toString()}';
}

String formatAngka(num value) {
  final int rounded = value.round();
  final bool negative = rounded < 0;
  final String digits = rounded.abs().toString();
  final StringBuffer buffer = StringBuffer();

  for (int index = 0; index < digits.length; index++) {
    if (index > 0 && (digits.length - index) % 3 == 0) {
      buffer.write('.');
    }
    buffer.write(digits[index]);
  }

  return '${negative ? '-' : ''}$buffer';
}

String formatTanggal(DateTime? value, {bool withTime = true, bool longMonth = false}) {
  if (value == null) return '-';
  final DateTime date = value.toLocal();
  final List<String> months = longMonth ? _bulanPanjang : _bulanSingkat;
  final String base = '${date.day} ${months[date.month - 1]} ${date.year}';

  if (!withTime) return base;

  final String hour = date.hour.toString().padLeft(2, '0');
  final String minute = date.minute.toString().padLeft(2, '0');
  return '$base • $hour:$minute';
}

String formatTanggalSingkat(DateTime? value) => formatTanggal(value, withTime: false);

String orderStatusLabel(String status) {
  switch (status) {
    case 'pending':
      return 'Menunggu Pembayaran';
    case 'processing':
      return 'Diproses';
    case 'shipped':
      return 'Dikirim';
    case 'completed':
      return 'Selesai';
    case 'cancelled':
      return 'Dibatalkan';
    default:
      return status;
  }
}

String paymentStatusLabel(String status) {
  switch (status) {
    case 'pending':
      return 'Menunggu Pembayaran';
    case 'success':
      return 'Pembayaran Berhasil';
    case 'expired':
      return 'Kedaluwarsa';
    case 'failed':
      return 'Gagal';
    case 'refunded':
      return 'Dikembalikan';
    default:
      return status;
  }
}

String productBadgeLabel(String? badge) {
  switch (badge) {
    case 'new':
      return 'Baru';
    case 'best':
      return 'Terlaris';
    case 'sale':
      return 'Diskon';
    default:
      return '';
  }
}
