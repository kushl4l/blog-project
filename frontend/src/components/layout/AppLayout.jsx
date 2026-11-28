import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";

/**
 * Shared layout shell across public editorial pages and authenticated workspace routes.
 */
export default function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <Navbar />
      <main className="flex-1 py-8 sm:py-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
