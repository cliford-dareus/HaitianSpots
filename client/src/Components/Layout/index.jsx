import React, { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "../UI/Header";
import Footer from "../UI/Footer";
import LocationModal from "../LocationModal";

const Layout = () => {
  const { pathname } = useLocation();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [headerCityCommand, setHeaderCityCommand] = useState(null);
  const [selectedCity, setSelectedCity] = useState("");

  const isExplorerHome = pathname === "/";

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-[#111315]">
      <Header
        onOpenAddModal={() => setIsAddModalOpen(true)}
        selectedCity={selectedCity}
        onCitySearch={(city) =>
          setHeaderCityCommand({ city, ts: Date.now() })
        }
      />
      <main className="flex-1 w-full flex flex-col">
        <Outlet
          context={{
            openAddModal: () => setIsAddModalOpen(true),
            headerCityCommand,
            onSelectedCityChange: setSelectedCity,
          }}
        />
      </main>
      {!isExplorerHome && <Footer />}
      {isAddModalOpen && (
        <LocationModal setOpenModal={setIsAddModalOpen} />
      )}
    </div>
  );
};

export default Layout;
