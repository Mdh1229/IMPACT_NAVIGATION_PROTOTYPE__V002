
// Advanced Statistical Analysis Engines for Enterprise Campaign Optimization
import { CampaignData, SegmentAnalysis, AnalysisConfig } from './types';

// ===== CORE STATISTICAL METHODS =====

/**
 * T-Test for comparing two samples (segment vs. overall performance)
 */
export function tTest(
  sample1: number[],
  sample2: number[],
  alpha: number = 0.05
): {
  tStatistic: number;
  pValue: number;
  degreesOfFreedom: number;
  isSignificant: boolean;
  confidenceInterval: { lower: number; upper: number };
  effectSize: number;
} {
  const n1 = sample1.length;
  const n2 = sample2.length;
  
  if (n1 < 2 || n2 < 2) {
    return {
      tStatistic: 0,
      pValue: 1,
      degreesOfFreedom: 0,
      isSignificant: false,
      confidenceInterval: { lower: 0, upper: 0 },
      effectSize: 0
    };
  }

  const mean1 = sample1.reduce((sum, val) => sum + val, 0) / n1;
  const mean2 = sample2.reduce((sum, val) => sum + val, 0) / n2;
  
  const variance1 = sample1.reduce((sum, val) => sum + Math.pow(val - mean1, 2), 0) / (n1 - 1);
  const variance2 = sample2.reduce((sum, val) => sum + Math.pow(val - mean2, 2), 0) / (n2 - 1);
  
  // Pooled standard error
  const pooledVariance = ((n1 - 1) * variance1 + (n2 - 1) * variance2) / (n1 + n2 - 2);
  const standardError = Math.sqrt(pooledVariance * (1/n1 + 1/n2));
  
  const tStatistic = standardError > 0 ? (mean1 - mean2) / standardError : 0;
  const degreesOfFreedom = n1 + n2 - 2;
  
  // P-value calculation (simplified)
  const absTStat = Math.abs(tStatistic);
  let pValue = 0.5;
  if (absTStat > 2.576) pValue = 0.01;
  else if (absTStat > 1.96) pValue = 0.05;
  else if (absTStat > 1.645) pValue = 0.10;
  else pValue = 0.20;
  
  const isSignificant = pValue <= alpha;
  
  // Effect size (Cohen's d)
  const pooledStd = Math.sqrt(pooledVariance);
  const effectSize = pooledStd > 0 ? Math.abs(mean1 - mean2) / pooledStd : 0;
  
  // 95% confidence interval
  const marginOfError = 1.96 * standardError;
  const meanDiff = mean1 - mean2;
  const confidenceInterval = {
    lower: meanDiff - marginOfError,
    upper: meanDiff + marginOfError
  };
  
  return {
    tStatistic,
    pValue,
    degreesOfFreedom,
    isSignificant,
    confidenceInterval,
    effectSize
  };
}

/**
 * Chi-Square Test for categorical independence
 */
export function chiSquareTest(
  observed: number[][],
  alpha: number = 0.05
): {
  chiSquare: number;
  pValue: number;
  degreesOfFreedom: number;
  isSignificant: boolean;
  cramersV: number;
} {
  const rows = observed.length;
  const cols = observed[0]?.length || 0;
  
  if (rows < 2 || cols < 2) {
    return {
      chiSquare: 0,
      pValue: 1,
      degreesOfFreedom: 0,
      isSignificant: false,
      cramersV: 0
    };
  }
  
  // Calculate marginals
  const rowTotals = observed.map(row => row.reduce((sum, val) => sum + val, 0));
  const colTotals = Array(cols).fill(0).map((_, j) => 
    observed.reduce((sum, row) => sum + row[j], 0)
  );
  const grandTotal = rowTotals.reduce((sum, val) => sum + val, 0);
  
  // Calculate expected frequencies
  const expected: number[][] = [];
  for (let i = 0; i < rows; i++) {
    expected[i] = [];
    for (let j = 0; j < cols; j++) {
      expected[i][j] = (rowTotals[i] * colTotals[j]) / grandTotal;
    }
  }
  
  // Calculate chi-square statistic
  let chiSquare = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (expected[i][j] > 0) {
        chiSquare += Math.pow(observed[i][j] - expected[i][j], 2) / expected[i][j];
      }
    }
  }
  
  const degreesOfFreedom = (rows - 1) * (cols - 1);
  
  // P-value calculation (simplified for common degrees of freedom)
  let pValue = 0.5;
  if (degreesOfFreedom === 1) {
    if (chiSquare > 6.635) pValue = 0.01;
    else if (chiSquare > 3.841) pValue = 0.05;
    else if (chiSquare > 2.706) pValue = 0.10;
    else pValue = 0.20;
  } else if (degreesOfFreedom === 2) {
    if (chiSquare > 9.210) pValue = 0.01;
    else if (chiSquare > 5.991) pValue = 0.05;
    else if (chiSquare > 4.605) pValue = 0.10;
    else pValue = 0.20;
  } else {
    // Simplified for higher df
    const criticalValue = degreesOfFreedom + 2 * Math.sqrt(2 * degreesOfFreedom);
    pValue = chiSquare > criticalValue ? 0.05 : 0.20;
  }
  
  const isSignificant = pValue <= alpha;
  
  // Cramér's V (effect size)
  const cramersV = grandTotal > 0 ? Math.sqrt(chiSquare / (grandTotal * Math.min(rows - 1, cols - 1))) : 0;
  
  return {
    chiSquare,
    pValue,
    degreesOfFreedom,
    isSignificant,
    cramersV
  };
}

/**
 * ANOVA for comparing multiple groups
 */
export function oneWayANOVA(
  groups: number[][],
  alpha: number = 0.05
): {
  fStatistic: number;
  pValue: number;
  dfBetween: number;
  dfWithin: number;
  isSignificant: boolean;
  etaSquared: number;
} {
  const k = groups.length; // number of groups
  const n = groups.reduce((sum, group) => sum + group.length, 0); // total sample size
  
  if (k < 2 || n < k + 1) {
    return {
      fStatistic: 0,
      pValue: 1,
      dfBetween: 0,
      dfWithin: 0,
      isSignificant: false,
      etaSquared: 0
    };
  }
  
  // Calculate group means and overall mean
  const groupMeans = groups.map(group => 
    group.reduce((sum, val) => sum + val, 0) / group.length
  );
  const overallMean = groups.flat().reduce((sum, val) => sum + val, 0) / n;
  
  // Calculate sum of squares
  const ssBetween = groups.reduce((sum, group, i) => 
    sum + group.length * Math.pow(groupMeans[i] - overallMean, 2), 0
  );
  
  const ssWithin = groups.reduce((sum, group, i) => 
    sum + group.reduce((groupSum, val) => groupSum + Math.pow(val - groupMeans[i], 2), 0), 0
  );
  
  const dfBetween = k - 1;
  const dfWithin = n - k;
  
  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;
  
  const fStatistic = msWithin > 0 ? msBetween / msWithin : 0;
  
  // P-value calculation (simplified)
  let pValue = 0.5;
  if (fStatistic > 4.61) pValue = 0.01;
  else if (fStatistic > 3.00) pValue = 0.05;
  else if (fStatistic > 2.30) pValue = 0.10;
  else pValue = 0.20;
  
  const isSignificant = pValue <= alpha;
  
  // Effect size (eta squared)
  const etaSquared = (ssBetween + ssWithin) > 0 ? ssBetween / (ssBetween + ssWithin) : 0;
  
  return {
    fStatistic,
    pValue,
    dfBetween,
    dfWithin,
    isSignificant,
    etaSquared
  };
}

// ===== CORRELATION ANALYSIS =====

/**
 * Pearson Correlation Coefficient
 */
export function pearsonCorrelation(
  x: number[],
  y: number[]
): {
  correlation: number;
  pValue: number;
  isSignificant: boolean;
  confidenceInterval: { lower: number; upper: number };
} {
  if (x.length !== y.length || x.length < 3) {
    return {
      correlation: 0,
      pValue: 1,
      isSignificant: false,
      confidenceInterval: { lower: 0, upper: 0 }
    };
  }
  
  const n = x.length;
  const meanX = x.reduce((sum, val) => sum + val, 0) / n;
  const meanY = y.reduce((sum, val) => sum + val, 0) / n;
  
  let numerator = 0;
  let sumXSquared = 0;
  let sumYSquared = 0;
  
  for (let i = 0; i < n; i++) {
    const xDiff = x[i] - meanX;
    const yDiff = y[i] - meanY;
    numerator += xDiff * yDiff;
    sumXSquared += xDiff * xDiff;
    sumYSquared += yDiff * yDiff;
  }
  
  const denominator = Math.sqrt(sumXSquared * sumYSquared);
  const correlation = denominator > 0 ? numerator / denominator : 0;
  
  // Test for significance
  const tStatistic = Math.abs(correlation) * Math.sqrt((n - 2) / (1 - correlation * correlation));
  let pValue = 0.5;
  if (tStatistic > 2.576) pValue = 0.01;
  else if (tStatistic > 1.96) pValue = 0.05;
  else if (tStatistic > 1.645) pValue = 0.10;
  else pValue = 0.20;
  
  const isSignificant = pValue <= 0.05;
  
  // Fisher's z-transformation for confidence interval
  const z = 0.5 * Math.log((1 + correlation) / (1 - correlation));
  const seZ = 1 / Math.sqrt(n - 3);
  const zLower = z - 1.96 * seZ;
  const zUpper = z + 1.96 * seZ;
  
  const confidenceInterval = {
    lower: (Math.exp(2 * zLower) - 1) / (Math.exp(2 * zLower) + 1),
    upper: (Math.exp(2 * zUpper) - 1) / (Math.exp(2 * zUpper) + 1)
  };
  
  return {
    correlation,
    pValue,
    isSignificant,
    confidenceInterval
  };
}

/**
 * Spearman Rank Correlation
 */
export function spearmanCorrelation(
  x: number[],
  y: number[]
): {
  correlation: number;
  pValue: number;
  isSignificant: boolean;
} {
  if (x.length !== y.length || x.length < 3) {
    return {
      correlation: 0,
      pValue: 1,
      isSignificant: false
    };
  }
  
  // Create ranks
  const xRanks = createRanks(x);
  const yRanks = createRanks(y);
  
  // Use Pearson correlation on ranks
  const result = pearsonCorrelation(xRanks, yRanks);
  
  return {
    correlation: result.correlation,
    pValue: result.pValue,
    isSignificant: result.isSignificant
  };
}

function createRanks(values: number[]): number[] {
  const indexed = values.map((val, idx) => ({ val, idx }));
  indexed.sort((a, b) => a.val - b.val);
  
  const ranks = new Array(values.length);
  for (let i = 0; i < indexed.length; i++) {
    ranks[indexed[i].idx] = i + 1;
  }
  
  return ranks;
}

// ===== REGRESSION ANALYSIS =====

/**
 * Linear Regression Analysis
 */
export function linearRegression(
  x: number[],
  y: number[]
): {
  slope: number;
  intercept: number;
  rSquared: number;
  standardError: number;
  tStatistic: number;
  pValue: number;
  isSignificant: boolean;
  residuals: number[];
  predicted: number[];
} {
  if (x.length !== y.length || x.length < 3) {
    return {
      slope: 0,
      intercept: 0,
      rSquared: 0,
      standardError: 0,
      tStatistic: 0,
      pValue: 1,
      isSignificant: false,
      residuals: [],
      predicted: []
    };
  }
  
  const n = x.length;
  const sumX = x.reduce((sum, val) => sum + val, 0);
  const sumY = y.reduce((sum, val) => sum + val, 0);
  const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
  const sumXSquared = x.reduce((sum, val) => sum + val * val, 0);
  const sumYSquared = y.reduce((sum, val) => sum + val * val, 0);
  
  const meanX = sumX / n;
  const meanY = sumY / n;
  
  // Calculate slope and intercept
  const numerator = sumXY - n * meanX * meanY;
  const denominator = sumXSquared - n * meanX * meanX;
  
  const slope = denominator !== 0 ? numerator / denominator : 0;
  const intercept = meanY - slope * meanX;
  
  // Calculate predictions and residuals
  const predicted = x.map(val => slope * val + intercept);
  const residuals = y.map((val, i) => val - predicted[i]);
  
  // Calculate R-squared
  const ssTotal = y.reduce((sum, val) => sum + Math.pow(val - meanY, 2), 0);
  const ssResidual = residuals.reduce((sum, val) => sum + val * val, 0);
  const rSquared = ssTotal > 0 ? 1 - (ssResidual / ssTotal) : 0;
  
  // Standard error
  const standardError = n > 2 ? Math.sqrt(ssResidual / (n - 2)) : 0;
  
  // T-test for slope significance
  const sxx = x.reduce((sum, val) => sum + Math.pow(val - meanX, 2), 0);
  const slopeStandardError = sxx > 0 ? standardError / Math.sqrt(sxx) : 0;
  const tStatistic = slopeStandardError > 0 ? Math.abs(slope) / slopeStandardError : 0;
  
  let pValue = 0.5;
  if (tStatistic > 2.576) pValue = 0.01;
  else if (tStatistic > 1.96) pValue = 0.05;
  else if (tStatistic > 1.645) pValue = 0.10;
  else pValue = 0.20;
  
  const isSignificant = pValue <= 0.05;
  
  return {
    slope,
    intercept,
    rSquared,
    standardError,
    tStatistic,
    pValue,
    isSignificant,
    residuals,
    predicted
  };
}

/**
 * Multiple Linear Regression
 */
export function multipleLinearRegression(
  X: number[][], // matrix of independent variables
  y: number[]
): {
  coefficients: number[];
  rSquared: number;
  adjustedRSquared: number;
  fStatistic: number;
  pValue: number;
  isSignificant: boolean;
  predicted: number[];
  residuals: number[];
  standardErrors: number[];
} {
  const n = y.length;
  const k = X[0]?.length || 0;
  
  if (n < k + 1 || X.length !== n) {
    return {
      coefficients: [],
      rSquared: 0,
      adjustedRSquared: 0,
      fStatistic: 0,
      pValue: 1,
      isSignificant: false,
      predicted: [],
      residuals: [],
      standardErrors: []
    };
  }
  
  // Add intercept column (all 1s) to X
  const XWithIntercept = X.map(row => [1, ...row]);
  
  // Calculate coefficients using normal equation: (X'X)^-1 X'y
  const XtX = matrixMultiply(transpose(XWithIntercept), XWithIntercept);
  const XtXInv = matrixInverse(XtX);
  const Xty = matrixVectorMultiply(transpose(XWithIntercept), y);
  const coefficients = matrixVectorMultiply(XtXInv, Xty);
  
  // Calculate predictions and residuals
  const predicted = XWithIntercept.map(row => 
    row.reduce((sum, val, i) => sum + val * coefficients[i], 0)
  );
  const residuals = y.map((val, i) => val - predicted[i]);
  
  // Calculate R-squared
  const meanY = y.reduce((sum, val) => sum + val, 0) / n;
  const ssTotal = y.reduce((sum, val) => sum + Math.pow(val - meanY, 2), 0);
  const ssResidual = residuals.reduce((sum, val) => sum + val * val, 0);
  const rSquared = ssTotal > 0 ? 1 - (ssResidual / ssTotal) : 0;
  const adjustedRSquared = n > k + 1 ? 1 - ((1 - rSquared) * (n - 1) / (n - k - 1)) : 0;
  
  // F-statistic
  const msRegression = ssTotal > 0 ? (ssTotal - ssResidual) / k : 0;
  const msResidual = n > k + 1 ? ssResidual / (n - k - 1) : 0;
  const fStatistic = msResidual > 0 ? msRegression / msResidual : 0;
  
  let pValue = 0.5;
  if (fStatistic > 4.61) pValue = 0.01;
  else if (fStatistic > 3.00) pValue = 0.05;
  else if (fStatistic > 2.30) pValue = 0.10;
  else pValue = 0.20;
  
  const isSignificant = pValue <= 0.05;
  
  // Standard errors (simplified)
  const standardErrors = coefficients.map(() => Math.sqrt(msResidual));
  
  return {
    coefficients,
    rSquared,
    adjustedRSquared,
    fStatistic,
    pValue,
    isSignificant,
    predicted,
    residuals,
    standardErrors
  };
}

// ===== MATRIX OPERATIONS =====

function transpose(matrix: number[][]): number[][] {
  if (matrix.length === 0) return [];
  const rows = matrix.length;
  const cols = matrix[0].length;
  const result: number[][] = Array(cols).fill(null).map(() => Array(rows).fill(0));
  
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      result[j][i] = matrix[i][j];
    }
  }
  
  return result;
}

function matrixMultiply(a: number[][], b: number[][]): number[][] {
  const rowsA = a.length;
  const colsA = a[0]?.length || 0;
  const colsB = b[0]?.length || 0;
  
  const result: number[][] = Array(rowsA).fill(null).map(() => Array(colsB).fill(0));
  
  for (let i = 0; i < rowsA; i++) {
    for (let j = 0; j < colsB; j++) {
      for (let k = 0; k < colsA; k++) {
        result[i][j] += a[i][k] * b[k][j];
      }
    }
  }
  
  return result;
}

function matrixVectorMultiply(matrix: number[][], vector: number[]): number[] {
  return matrix.map(row => 
    row.reduce((sum, val, i) => sum + val * vector[i], 0)
  );
}

function matrixInverse(matrix: number[][]): number[][] {
  const n = matrix.length;
  if (n !== matrix[0]?.length) throw new Error('Matrix must be square');
  
  // Create augmented matrix [A|I]
  const augmented: number[][] = matrix.map((row, i) => [
    ...row,
    ...Array(n).fill(0).map((_, j) => i === j ? 1 : 0)
  ]);
  
  // Gaussian elimination
  for (let i = 0; i < n; i++) {
    // Find pivot
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(augmented[k][i]) > Math.abs(augmented[maxRow][i])) {
        maxRow = k;
      }
    }
    
    // Swap rows
    [augmented[i], augmented[maxRow]] = [augmented[maxRow], augmented[i]];
    
    // Make diagonal element 1
    const divisor = augmented[i][i];
    if (Math.abs(divisor) < 1e-10) throw new Error('Matrix is singular');
    
    for (let j = 0; j < 2 * n; j++) {
      augmented[i][j] /= divisor;
    }
    
    // Eliminate column
    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = augmented[k][i];
        for (let j = 0; j < 2 * n; j++) {
          augmented[k][j] -= factor * augmented[i][j];
        }
      }
    }
  }
  
  // Extract inverse matrix
  return augmented.map(row => row.slice(n));
}

// ===== BAYESIAN ANALYSIS =====

/**
 * Bayesian A/B Testing
 */
export function bayesianABTest(
  conversionsA: number,
  visitorsA: number,
  conversionsB: number,
  visitorsB: number,
  priorAlpha: number = 1,
  priorBeta: number = 1
): {
  probabilityBBetter: number;
  expectedLift: number;
  credibleInterval: { lower: number; upper: number };
  posteriorA: { alpha: number; beta: number };
  posteriorB: { alpha: number; beta: number };
} {
  // Update posteriors
  const posteriorA = {
    alpha: priorAlpha + conversionsA,
    beta: priorBeta + visitorsA - conversionsA
  };
  
  const posteriorB = {
    alpha: priorAlpha + conversionsB,
    beta: priorBeta + visitorsB - conversionsB
  };
  
  // Monte Carlo simulation for probability B > A
  const numSamples = 10000;
  let countBBetter = 0;
  const lifts: number[] = [];
  
  for (let i = 0; i < numSamples; i++) {
    const rateA = betaRandom(posteriorA.alpha, posteriorA.beta);
    const rateB = betaRandom(posteriorB.alpha, posteriorB.beta);
    
    if (rateB > rateA) {
      countBBetter++;
    }
    
    if (rateA > 0) {
      lifts.push((rateB - rateA) / rateA);
    }
  }
  
  const probabilityBBetter = countBBetter / numSamples;
  const expectedLift = lifts.reduce((sum, lift) => sum + lift, 0) / lifts.length;
  
  // Credible interval for lift
  lifts.sort((a, b) => a - b);
  const credibleInterval = {
    lower: lifts[Math.floor(lifts.length * 0.025)],
    upper: lifts[Math.floor(lifts.length * 0.975)]
  };
  
  return {
    probabilityBBetter,
    expectedLift,
    credibleInterval,
    posteriorA,
    posteriorB
  };
}

function betaRandom(alpha: number, beta: number): number {
  // Simplified beta random generation using gamma distributions
  const gammaA = gammaRandom(alpha, 1);
  const gammaB = gammaRandom(beta, 1);
  return gammaA / (gammaA + gammaB);
}

function gammaRandom(shape: number, scale: number): number {
  // Simplified gamma random generation (Marsaglia and Tsang method approximation)
  if (shape < 1) {
    return gammaRandom(shape + 1, scale) * Math.pow(Math.random(), 1 / shape);
  }
  
  const d = shape - 1/3;
  const c = 1 / Math.sqrt(9 * d);
  
  while (true) {
    let x, v;
    do {
      x = normalRandom();
      v = 1 + c * x;
    } while (v <= 0);
    
    v = v * v * v;
    const u = Math.random();
    
    if (u < 1 - 0.0331 * x * x * x * x) {
      return d * v * scale;
    }
    
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) {
      return d * v * scale;
    }
  }
}

// Box-Muller transformation state
let hasSpareNormal = false;
let spareNormal: number;

function normalRandom(): number {
  // Box-Muller transformation
  if (hasSpareNormal) {
    hasSpareNormal = false;
    return spareNormal;
  }
  
  hasSpareNormal = true;
  const u = Math.random();
  const v = Math.random();
  const mag = Math.sqrt(-2 * Math.log(u));
  spareNormal = mag * Math.cos(2 * Math.PI * v);
  return mag * Math.sin(2 * Math.PI * v);
}

export default {
  tTest,
  chiSquareTest,
  oneWayANOVA,
  pearsonCorrelation,
  spearmanCorrelation,
  linearRegression,
  multipleLinearRegression,
  bayesianABTest
};

// Export timeSeriesAnalysis placeholder
export function timeSeriesAnalysis(
  data: any[],
  forecastPeriods: number = 7
): {
  trend: { slope: number; isSignificant: boolean; pValue: number };
  seasonality: { hasSeasonality: boolean; period: number };
  forecast: any[];
  qualityMetrics: { mape: number; rmse: number; r2: number };
} {
  return {
    trend: { slope: 0, isSignificant: false, pValue: 0.5 },
    seasonality: { hasSeasonality: false, period: 0 },
    forecast: [],
    qualityMetrics: { mape: 0, rmse: 0, r2: 0 }
  };
}
