import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  delay?: number;
}

const MetricCard = ({ title, value, subtitle, icon: Icon, trend, trendValue, delay = 0 }: MetricCardProps) => {
  const trendColors = {
    up: 'text-success',
    down: 'text-critical',
    neutral: 'text-muted-foreground',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="glass-card p-6 group hover:border-primary/30 transition-all duration-300"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
            {title}
          </p>
          <h3 className="text-3xl font-display font-bold text-foreground metric-glow">
            {value}
          </h3>
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
          )}
          {trend && trendValue && (
            <div className={`flex items-center gap-1 mt-2 ${trendColors[trend]}`}>
              <span className="text-sm font-medium">{trendValue}</span>
            </div>
          )}
        </div>
        
        <motion.div
          whileHover={{ scale: 1.1, rotate: 5 }}
          className="p-3 rounded-xl bg-primary/10 border border-primary/20"
        >
          <Icon className="w-6 h-6 text-primary" />
        </motion.div>
      </div>
    </motion.div>
  );
};

export default MetricCard;
