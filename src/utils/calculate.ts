import type { CalculatorResult, FeeSettings } from '../types';

const DEFAULT_FEE: FeeSettings = {
  marketFeeRate: 0.10,
  platformFeeRate: 0.05,
};

export function calculateTotalFeeRate(fee: FeeSettings): number {
  return fee.marketFeeRate + fee.platformFeeRate;
}

export function calculateRevenueWithFees(
  steamPrice: number,
  fee: FeeSettings,
): {
  steamFee: number;
  platformFee: number;
  netRevenue: number;
} {
  const steamFee = roundTo(steamPrice * fee.marketFeeRate, 2);
  const platformFee = roundTo(steamPrice * fee.platformFeeRate, 2);
  const netRevenue = roundTo(steamPrice * (1 - fee.marketFeeRate - fee.platformFeeRate), 2);
  return { steamFee, platformFee, netRevenue };
}

// 计算折扣率： buffPrice / netRevenue * 100
// 表示用多少人民币换到了 1 元 Steam 余额，数值越低越划算
export function calculateDiscountRate(
  buffPrice: number,
  netRevenue: number,
): number | null {
  if (netRevenue <= 0 || buffPrice < 0) return null;
  return roundTo((buffPrice / netRevenue) * 100, 2);
}

// 兼容旧接口，使用默认费率
export function calculate(
  inputs: {
    buffPrice: number;
    steamPrice: number;
    cooldownDays?: number;
  },
  feeOverrides?: Partial<FeeSettings>,
): CalculatorResult {
  const fee: FeeSettings = {
    marketFeeRate: feeOverrides?.marketFeeRate ?? DEFAULT_FEE.marketFeeRate,
    platformFeeRate: feeOverrides?.platformFeeRate ?? DEFAULT_FEE.platformFeeRate,
  };

  const { buffPrice, steamPrice } = inputs;
  const grossRevenue = steamPrice;
  const { steamFee, platformFee, netRevenue } = calculateRevenueWithFees(steamPrice, fee);
  const actualValue = netRevenue;
  const cost = roundTo(buffPrice, 2);
  const profit = roundTo(actualValue - cost, 2);
  const roiPercent = cost > 0 ? roundTo((profit / cost) * 100, 2) : 0;
  const totalFeeRate = calculateTotalFeeRate(fee);
  const discountRate = calculateDiscountRate(cost, netRevenue);

  return {
    grossRevenue,
    totalFeeRate,
    steamFee,
    platformFee,
    netRevenue,
    actualValue,
    cost,
    profit,
    roiPercent,
    discountRate,
    isProfitable: profit > 0,
  };
}

export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export { DEFAULT_FEE };
