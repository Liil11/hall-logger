import { useEffect } from "react";
import TopBar from "../components/TopBar";
import UserReservations from "../components/UserReservations";
import { getRole } from "../utils/auth";

const ReservationsPage = () => {
  const role = getRole();

  useEffect(() => {
    if (role !== "user") {
      window.location.replace("/");
    }
  }, [role]);

  if (role !== "user") return null;

  return (
    <>
      <TopBar />
      <main className="flex w-full flex-1 flex-col gap-4 px-4 py-4 pb-12 sm:px-8 sm:py-6">
        <div>
          <a href="/" className="text-[0.8rem] text-slate-500 transition hover:text-indigo-700">
            ← Semua tempat
          </a>
        </div>
        <UserReservations />
      </main>
    </>
  );
};

export default ReservationsPage;
