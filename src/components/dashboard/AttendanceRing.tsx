import { motion } from 'framer-motion';

interface AttendanceRingProps {
    percentage: number;
    label: string;
    color: string;
    size?: number;
}

const AttendanceRing = ({ percentage, label, color, size = 120 }: AttendanceRingProps) => {
    const radius = (size / 2) - 10;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
        <div className="flex flex-col items-center gap-4">
            <div className="relative" style={{ width: size, height: size }}>
                {/* Background Track */}
                <svg className="w-full h-full -rotate-90">
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="transparent"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-white/5"
                    />
                    {/* Progress Circle */}
                    <motion.circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="transparent"
                        stroke={color}
                        strokeWidth="8"
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        strokeLinecap="round"
                        className="drop-shadow-[0_0_8px_var(--tw-shadow-color)]"
                        style={{ '--tw-shadow-color': color } as any}
                    />
                </svg>

                {/* Center Text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-xl font-display font-bold text-foreground"
                    >
                        {percentage}%
                    </motion.span>
                </div>
            </div>
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">{label}</span>

            {percentage < 75 && (
                <span className="text-[10px] bg-critical/10 text-critical px-2 py-0.5 rounded-full font-bold">
                    LOW ATTENDANCE
                </span>
            )}
        </div>
    );
};

export default AttendanceRing;
