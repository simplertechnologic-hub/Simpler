// Monetary BR formatter — R$ 4.700.000,00
export const formatBRL = (value) => {
  const n = Number(value);
  if (!isFinite(n)) return 'R$ 0,00';
  return n.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

// Number only, no currency symbol
export const formatNumber = (value, decimals = 0) => {
  const n = Number(value);
  if (!isFinite(n)) return '0';
  return n.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};
