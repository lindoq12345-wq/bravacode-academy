export const academyPricing = Object.freeze({
  ownCertificateCents: 1990,
  partnerCertificateCents: 4990,
  premiumMonthlyCents: 2990,
  estimatedPaymentFeeRate: 0.02,
  partnerCertification: null,
});

export function isPartnerCertificationConfigured(partnership) {
  return partnership?.formalAgreementConfirmed === true &&
    ["institutionName", "courseTitle", "termsUrl"].every((key) =>
      typeof partnership[key] === "string" && partnership[key].trim().length > 0
    );
}

export function estimateMonthlyRevenue({
  activeStudents,
  buyerPercentage,
  certificatePriceCents,
  paymentFeeRate = academyPricing.estimatedPaymentFeeRate,
}) {
  if (!Number.isSafeInteger(activeStudents) || activeStudents < 0) {
    throw new TypeError("Informe uma quantidade inteira e não negativa de alunos.");
  }
  if (!Number.isFinite(buyerPercentage) || buyerPercentage < 0 || buyerPercentage > 100) {
    throw new TypeError("O percentual de compradores deve estar entre 0 e 100.");
  }
  if (!Number.isSafeInteger(certificatePriceCents) || certificatePriceCents < 1) {
    throw new TypeError("O preço do certificado deve ser informado em centavos.");
  }
  if (!Number.isFinite(paymentFeeRate) || paymentFeeRate < 0 || paymentFeeRate > 1) {
    throw new TypeError("A taxa estimada deve estar entre 0% e 100%.");
  }

  const certificatesSold = Math.floor(activeStudents * buyerPercentage / 100);
  const grossRevenueCents = certificatesSold * certificatePriceCents;
  if (!Number.isSafeInteger(grossRevenueCents)) {
    throw new RangeError("O valor estimado excede o limite suportado.");
  }
  const estimatedFeeCents = Math.round(grossRevenueCents * paymentFeeRate);

  return {
    certificatesSold,
    grossRevenueCents,
    estimatedFeeCents,
    revenueAfterEstimatedFeesCents: grossRevenueCents - estimatedFeeCents,
  };
}
