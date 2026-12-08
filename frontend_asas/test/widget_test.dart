import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_asas/utils/formatters.dart';

void main() {
  test('formatRupiah memakai pemisah ribuan titik', () {
    expect(formatRupiah(150000), 'Rp150.000');
    expect(formatRupiah(1250000), 'Rp1.250.000');
    expect(formatRupiah(0), 'Rp0');
  });
}
