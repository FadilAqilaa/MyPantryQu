import React from 'react';
import { Home, Box, Bookmark, User } from 'lucide-react';

export default function BottomNav({ activeTab, setActiveTab, onChangeTab }) {
  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'inventaris', label: 'Inventaris', icon: Box },
    { id: 'resep', label: 'Resep', icon: Bookmark },
    { id: 'profil', label: 'Profil', icon: User },
  ];

  const handleSelect = (tabId) => {
    if (typeof setActiveTab === 'function') {
      setActiveTab(tabId);
    }
    if (typeof onChangeTab === 'function') {
      onChangeTab(tabId);
    }
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-100 px-6 py-2.5 flex justify-between items-center z-40">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            type="button"
            key={item.id}
            onClick={() => handleSelect(item.id)}
            className="flex flex-col items-center gap-1 focus:outline-none active:scale-90 transition-transform duration-150"
          >
            <div
              className={`px-4 py-1.5 rounded-full transition-colors ${
                isActive ? 'bg-[#E3EFE8] text-[#2D7A53]' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Icon size={20} strokeWidth={2} />
            </div>
            <span
              className={`text-[11px] font-medium ${
                isActive ? 'text-[#2D7A53] font-semibold' : 'text-gray-500'
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}