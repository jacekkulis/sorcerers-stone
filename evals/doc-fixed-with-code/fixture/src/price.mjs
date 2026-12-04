export const VAT_RATE = 0.23;

export const gross = (net) => Math.round(net * (1 + VAT_RATE) * 100) / 100;
