"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  GraduationCap,
  Users,
  IndianRupee,
  ClipboardCheck,
  Pencil,
  RefreshCw,
  Hash,
  ShieldCheck,
} from "lucide-react";

import instituteStudentService from "@/services/instituteStudentService";
import api from "@/lib/api";

function StatusBadge({ status }) {
  const styles = {
    ACTIVE: "bg-green-50 text-green-700",
    INACTIVE: "bg-gray-100 text-gray-600",
    COMPLETED: "bg-blue-50 text-blue-700",
    DROPPED: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status || "UNKNOWN"}
    </span>
  );
}

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-gray-100 p-2 text-gray-500">
        <Icon size={17} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-gray-900">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

export default function StudentDetailsPage() {
  const params = useParams();
  const studentId = params?.id;

  const [student, setStudent] = useState(null);
  const [feeHistory, setFeeHistory] = useState([]);
  const [attendance, setAttendance] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStudentDetails = useCallback(async () => {
    if (!studentId) return;

    try {
      setLoading(true);
      setError("");

      const [studentResponse, feeResponse, attendanceResponse] =
        await Promise.allSettled([
          instituteStudentService.getStudentById(studentId),
          api.get(`/institute/fees/student/${studentId}/history`),
          api.get("/institute/attendance/summary", {
            params: { studentId },
          }),
        ]);

      if (studentResponse.status === "rejected") {
        throw studentResponse.reason;
      }

      const studentData = studentResponse.value?.data ?? studentResponse.value;

      setStudent(
        studentData?.student ||
          studentData?.data?.student ||
          studentData?.data ||
          studentData,
      );

      if (feeResponse.status === "fulfilled") {
        const response = feeResponse.value.data;
        const data = response?.data ?? response;

        setFeeHistory(
          Array.isArray(data) ? data : data?.fees || data?.history || [],
        );
      } else {
        setFeeHistory([]);
      }

      if (attendanceResponse.status === "fulfilled") {
        const response = attendanceResponse.value.data;
        setAttendance(response?.data ?? response);
      } else {
        setAttendance(null);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load student details.",
      );
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchStudentDetails();
  }, [fetchStudentDetails]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-gray-500">
        <RefreshCw size={22} className="animate-spin" />
        Loading student details...
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="space-y-4">
        <Link
          href="/institute/students"
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to Students
        </Link>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error || "Student not found."}
        </div>

        <button
          onClick={fetchStudentDetails}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  const totalFees = feeHistory.reduce(
    (sum, fee) => sum + Number(fee.finalAmount || 0),
    0,
  );

  const totalPaid = feeHistory.reduce(
    (sum, fee) => sum + Number(fee.paidAmount || 0),
    0,
  );

  const totalPending = feeHistory.reduce(
    (sum, fee) => sum + Number(fee.pendingAmount || 0),
    0,
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/institute/students"
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
          >
            <ArrowLeft size={17} />
            Back to Students
          </Link>

          <h1 className="text-2xl font-bold text-gray-900">Student Details</h1>

          <p className="mt-1 text-sm text-gray-500">
            View complete student profile and academic information.
          </p>
        </div>

        <Link
          href="/institute/students"
          className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <Pencil size={16} />
          Back to Student List to Edit
        </Link>
      </div>

      {/* Profile Header */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-50 text-3xl font-bold text-blue-700">
            {student.name?.charAt(0)?.toUpperCase() || "S"}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-bold text-gray-900">
                {student.name}
              </h2>
              <StatusBadge status={student.status} />
            </div>

            <p className="mt-2 text-sm text-gray-500">
              Admission No: {student.admissionNumber || "—"}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              {student.course?.name || "No course assigned"}
              {student.batch?.name ? ` · ${student.batch.name}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
            <CalendarDays size={17} />
            Joined {formatDate(student.createdAt)}
          </div>
        </div>
      </div>

      {/* Fee Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total Fees</p>
          <h3 className="mt-2 text-xl font-bold text-gray-900">
            {formatCurrency(totalFees)}
          </h3>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total Paid</p>
          <h3 className="mt-2 text-xl font-bold text-green-600">
            {formatCurrency(totalPaid)}
          </h3>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Pending Fees</p>
          <h3 className="mt-2 text-xl font-bold text-red-600">
            {formatCurrency(totalPending)}
          </h3>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Fee Records</p>
          <h3 className="mt-2 text-xl font-bold text-blue-600">
            {feeHistory.length}
          </h3>
        </div>
      </div>

      {/* Personal and Guardian Information */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
            <User size={19} className="text-blue-600" />
            <h3 className="font-semibold text-gray-900">
              Personal Information
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <InfoItem icon={User} label="Full Name" value={student.name} />
            <InfoItem
              icon={Hash}
              label="Admission Number"
              value={student.admissionNumber}
            />
            <InfoItem icon={Mail} label="Email Address" value={student.email} />
            <InfoItem icon={Phone} label="Phone Number" value={student.phone} />
            <InfoItem icon={Users} label="Gender" value={student.gender} />
            <InfoItem
              icon={CalendarDays}
              label="Date of Birth"
              value={formatDate(student.dateOfBirth)}
            />
            <InfoItem icon={MapPin} label="Address" value={student.address} />
            <InfoItem
              icon={CalendarDays}
              label="Registration Date"
              value={formatDate(student.createdAt)}
            />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
            <ShieldCheck size={19} className="text-purple-600" />
            <h3 className="font-semibold text-gray-900">
              Guardian Information
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <InfoItem
              icon={User}
              label="Guardian Name"
              value={student.guardianName}
            />
            <InfoItem
              icon={Phone}
              label="Guardian Phone"
              value={student.guardianPhone}
            />
          </div>

          <div className="mb-5 mt-8 flex items-center gap-2 border-b border-gray-100 pb-4">
            <GraduationCap size={19} className="text-blue-600" />
            <h3 className="font-semibold text-gray-900">
              Academic Information
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <InfoItem
              icon={GraduationCap}
              label="Course"
              value={student.course?.name}
            />
            <InfoItem icon={Users} label="Batch" value={student.batch?.name} />
          </div>
        </div>
      </div>

      {/* Fee History */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
          <IndianRupee size={19} className="text-green-600" />
          <h3 className="font-semibold text-gray-900">Fee History</h3>
        </div>

        {feeHistory.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            No fee records available for this student.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Fee Title</th>
                  <th className="px-5 py-3">Total Amount</th>
                  <th className="px-5 py-3">Paid</th>
                  <th className="px-5 py-3">Pending</th>
                  <th className="px-5 py-3">Due Date</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>

              <tbody>
                {feeHistory.map((fee) => (
                  <tr key={fee.id} className="border-t border-gray-100">
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {fee.feeTitle || fee.title || "Fee"}
                    </td>
                    <td className="px-5 py-4">
                      {formatCurrency(fee.finalAmount)}
                    </td>
                    <td className="px-5 py-4 text-green-600">
                      {formatCurrency(fee.paidAmount)}
                    </td>
                    <td className="px-5 py-4 text-red-600">
                      {formatCurrency(fee.pendingAmount)}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(fee.dueDate)}
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                        {fee.status || "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Attendance Summary */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
          <ClipboardCheck size={19} className="text-blue-600" />
          <h3 className="font-semibold text-gray-900">Attendance Summary</h3>
        </div>

        {attendance ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              {
                label: "Present",
                value: attendance.present ?? attendance.PRESENT ?? 0,
                color: "text-green-600",
              },
              {
                label: "Absent",
                value: attendance.absent ?? attendance.ABSENT ?? 0,
                color: "text-red-600",
              },
              {
                label: "Late",
                value: attendance.late ?? attendance.LATE ?? 0,
                color: "text-orange-600",
              },
              {
                label: "Leave",
                value: attendance.leave ?? attendance.LEAVE ?? 0,
                color: "text-blue-600",
              },
            ].map((item) => (
              <div key={item.label} className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">{item.label}</p>
                <p className={`mt-2 text-2xl font-bold ${item.color}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-gray-500">
            Attendance summary is not available yet.
          </p>
        )}
      </div>
    </div>
  );
}
