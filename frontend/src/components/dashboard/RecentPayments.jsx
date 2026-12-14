
import Link from "next/link";
import { ArrowUpRight, CreditCard } from "lucide-react";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusStyles = {
  SUCCESS: "bg-emerald-50 text-emerald-700",
  CREATED: "bg-blue-50 text-blue-700",
  PENDING: "bg-amber-50 text-amber-700",
  FAILED: "bg-red-50 text-red-700",
  REFUNDED: "bg-purple-50 text-purple-700",
};

export default function RecentPayments({ payments = [] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 p-5">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Recent Payments
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Latest subscription transactions
          </p>
        </div>

        <Link
          href="/super-admin/subscription-payments"
          className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          View All <ArrowUpRight size={15} />
        </Link>
      </div>

      {payments.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead className="bg-slate-50">
              <tr>
                {["Institute", "Amount", "Date", "Status"].map(
                  (heading) => (
                    <th
                      key={heading}
                      className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      {heading}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {payments.map((payment) => {
                const status = String(
                  payment.status || "PENDING"
                ).toUpperCase();

                return (
                  <tr key={payment.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {payment.institute?.name || "Unknown Institute"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {payment.transactionId ||
                          payment.orderId ||
                          `Payment #${payment.id}`}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                      {formatCurrency(payment.amount)}
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-500">
                      {formatDate(
                        payment.paidAt || payment.createdAt
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          statusStyles[status] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12">
          <CreditCard size={30} className="text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-500">
            No payments found
          </p>
        </div>
      )}
    </div>
  );
}
