import { Outlet } from "react-router-dom";
import Header from "../organisms/Header";
import Footer from "../organisms/Footer";

const MainLayout = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header variant="account" />
      <main className="flex-1" style={{ background: "linear-gradient(90deg, #F9F9FC 0%, #ECECF8 100%)" }}>
        <div className="w-full h-screen px-5  overflow-hidden">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default MainLayout;