function escapeCsvCell(value) {
  const str = String(value ?? '');
  const formulaPrefix = /^[=+\-@\t\r]/.test(str) || /^[=+\-@]/.test(str.trimStart());
  const safeStr = formulaPrefix ? `'${str}` : str;
  if (/[",\n\r]/.test(safeStr)) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

export function exportTransactionsCsv(transactions, month) {
  const headers = ['Tanggal', 'Tipe', 'Kategori', 'Dompet Asal', 'Dompet Tujuan', 'Nominal (IDR)', 'Catatan'];
  const rows = transactions.map((tx) => [
    tx.date,
    tx.type,
    tx.category,
    tx.wallet_name || '',
    tx.to_wallet_name || '',
    tx.amount,
    tx.note || '',
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kawalduit-${month || 'transaksi'}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
