
import {
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color = "indigo",
}) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    blue: "bg-blue-50 text-blue-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-purple-50 text-purple-600",
    rose: "bg-rose-50 text-rose-600",
  };
 
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <h3 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </h3>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${
            colors[color] || colors.indigo
          }`}
        >
          {Icon && <Icon size={23} />}
        </div>
      </div>

      {description && (
        <div className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3">
          <span className="text-xs text-slate-500">
            {description}
          </span>
        </div>
      )}
    </div>
  );
}
