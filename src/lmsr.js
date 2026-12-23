// Hanson's logarithmic market scoring rule for a yes/no market.
// b sets liquidity: the bigger it is, the less one order moves the price.
export const priceYes = ({ yes, no }, b) => 1 / (1 + Math.exp((no - yes) / b));

export const buy = (q, side, shares) => ({ ...q, [side]: q[side] + shares });
