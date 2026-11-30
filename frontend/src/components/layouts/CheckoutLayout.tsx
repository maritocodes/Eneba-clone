import { Outlet } from "react-router-dom";
import Header from "../organisms/Header";
import Footer from "../organisms/Footer";

const MainLayout = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header variant="checkout" />
      <main className="flex-1 mt-10">
        <div>
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default MainLayout;