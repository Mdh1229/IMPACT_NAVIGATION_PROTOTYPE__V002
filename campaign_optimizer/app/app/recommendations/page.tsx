
import { Metadata } from 'next';
import EnhancedInsightsDashboard from '@/components/enhanced-insights-dashboard';

export const metadata: Metadata = {
  title: 'Optimization Recommendations - Campaign Optimizer',
  description: 'Statistically-backed campaign optimization recommendations with intelligent prioritization',
};

export default function RecommendationsPage() {
  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold tracking-tight text-foreground">
          Optimization Recommendations
        </h1>
        <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
          Statistically-validated recommendations for campaign optimization with intelligent risk assessment and priority scoring
        </p>
      </div>

      {/* Enhanced Insights Dashboard */}
      <EnhancedInsightsDashboard />
    </div>
  );
}
