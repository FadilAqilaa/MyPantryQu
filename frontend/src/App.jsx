import { useState } from "react";
import ResepPage from "./pages/ResepPage";
import AdminPage from "./pages/AdminPage";
import TrashGuideModal from "./components/TrashGuideModal";
import "./App.css";

export default function App() {
  const [activeTab, setActiveTab] = useState("resep");
  const [isTrashModalOpen, setIsTrashModalOpen] = useState(false);

  return (
    <div style={{ padding: "20px", maxWidth: "960px", margin: "0 auto" }}>
      <header style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
        <h1>MyPantryQu</h1>
        <button type="button" onClick={() => setActiveTab("resep")}>
          Daftar Resep
        </button>
        <button type="button" onClick={() => setActiveTab("admin")}>
          Admin
        </button>
        <button type="button" onClick={() => setIsTrashModalOpen(true)}>
          Panduan Sampah
        </button>
      </header>

      <main>
        {activeTab === "resep" ? <ResepPage /> : <AdminPage />}
      </main>

      <TrashGuideModal
        isOpen={isTrashModalOpen}
        onClose={() => setIsTrashModalOpen(false)}
      />
    </div>
  );
}