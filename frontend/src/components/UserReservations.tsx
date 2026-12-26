import { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import Spinner from "./Spinner";
import type { BookingRecord } from "../services/bookings";
import { bookingsService } from "../services/bookings";
import type { BookingStatus } from "../types/d.type";
import { currentUserId } from "../utils/auth";
import { formatDateKey } from "../utils/date";
import { dotClass } from "../utils/ui";

type StatusFilter = "all" | BookingStatus;

const STATUS_META: Record<BookingStatus, { label: string; badge: string; activePill: string }> = {
  pending: {
    label: "Pending",
    badge: "bg-amber-100 text-amber-700",
    activePill: "border-amber-300 bg-amber-50 text-amber-800",
  },
  approved: {
    label: "Diterima",
    badge: "bg-emerald-100 text-emerald-700",
    activePill: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
  rejected: {
    label: "Ditolak",
    badge: "bg-red-100 text-red-700",
    activePill: "border-red-300 bg-red-50 text-red-800",
  },
};

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Diterima" },
  { value: "rejected", label: "Ditolak" },
];

const UserReservations = ({ embedded = false }: { embedded?: boolean }) => {
  const userId = currentUserId();
  const [reservations, setReservations] = useState<BookingRecord[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    bookingsService
      .listByUser(userId)
      .then(setReservations)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [userId]);

  const counts = useMemo(() => {
    const result: Record<StatusFilter, number> = {
      all: reservations.length,
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    reservations.forEach((b) => {
      result[b.status] += 1;
    });
    return result;
  }, [reservations]);

  const filtered = useMemo(
    () => (filter === "all" ? reservations : reservations.filter((b) => b.status === filter)),
    [reservations, filter]
  );

  const handleCancel = async (booking: BookingRecord) => {
    if (!window.confirm(`Batalkan request "${booking.title}"?`)) return;
    setError("");
    setDeletingId(booking.id);
    try {
      await bookingsService.remove(booking.id);
      setReservations((prev) => prev.filter((b) => b.id !== booking.id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {embedded ? (
            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              Reservasi Saya
            </h2>
          ) : (
            <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Reservasi Saya
            </h1>
          )}
          <p className="mt-1 text-sm text-slate-500">
            Pantau status pengajuan booking tempat Anda.
          </p>
        </div>
        {embedded && (
          <a
            href="/reservations"
            className="text-[0.8rem] font-medium text-indigo-600 transition hover:text-indigo-800"
          >
            Lihat halaman penuh →
          </a>
        )}
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter status reservasi">
        {FILTER_OPTIONS.map((option) => {
          const active = filter === option.value;
          const activeClass =
            option.value === "all"
              ? "border-indigo-300 bg-indigo-50 text-indigo-800"
              : STATUS_META[option.value].activePill;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={active}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? activeClass
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
              onClick={() => setFilter(option.value)}
            >
              <span>{option.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[0.65rem] leading-none tabular-nums ${
                  active ? "bg-white/80 text-current" : "bg-slate-100 text-slate-500"
                }`}
              >
                {counts[option.value]}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[0.8rem] text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-400">
          <Spinner size={15} /> Memuat reservasi...
        </p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center">
          <p className="text-sm font-medium text-slate-600">
            {reservations.length === 0
              ? "Belum ada reservasi."
              : `Tidak ada reservasi dengan status ${FILTER_OPTIONS.find((o) => o.value === filter)?.label}.`}
          </p>
          <p className="mt-1 text-[0.8rem] text-slate-400">
            {reservations.length === 0
              ? "Pilih tempat untuk mengajukan booking baru."
              : "Coba pilih tag filter status lain."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((b) => {
            const hall = b.expand?.hall;
            const meta = STATUS_META[b.status];
            const reason = b.rejectionReason?.trim();
            return (
              <div
                key={b.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotClass[hall?.color ?? "purple"]}`}
                      />
                      <h3 className="truncate text-sm font-semibold text-slate-900">{b.title}</h3>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[0.8rem] text-slate-500">
                      {hall ? (
                        <a
                          href={`/halls/${b.hall}`}
                          className="font-medium text-slate-700 underline-offset-2 transition hover:text-indigo-700 hover:underline"
                        >
                          {hall.name}
                        </a>
                      ) : (
                        <span>Tempat dihapus</span>
                      )}{" "}
                      · {formatDateKey(b.dateKey)} ·{" "}
                      <span className="tabular-nums">
                        {b.start}–{b.end}
                      </span>
                    </p>
                  </div>

                  {b.status === "pending" && (
                    <button
                      type="button"
                      className="inline-flex w-max shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[0.75rem] font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 active:scale-95 disabled:cursor-default disabled:opacity-60"
                      disabled={deletingId === b.id}
                      onClick={() => handleCancel(b)}
                    >
                      {deletingId === b.id ? <Spinner size={13} /> : <Trash2 size={13} />}
                      Batalkan
                    </button>
                  )}
                </div>

                {b.status === "rejected" && reason && (
                  <div className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-[0.78rem] text-red-700">
                    <span className="font-semibold">Alasan penolakan:</span> {reason}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default UserReservations;
