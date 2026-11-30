import { Outlet } from "react-router-dom";
import Header from "../organisms/Header";
import Footer from "../organisms/Footer";

const AuthLayout = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header variant="auth" />
      <main className="flex-1 flex items-center">
        <div className="grid w-full max-w-[1690px] grid-cols-[2fr_380px] gap-12.5 mx-auto px-31.25">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AuthLayout;