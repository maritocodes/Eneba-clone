import CartButton from "../molecules/CartButton";
import Logo from "../atoms/Logo";
import Search from "../molecules/Search";
import { useAuth } from "../../contexts/AuthContext";
import AuthButton from "../atoms/AuthButton";
import UserButton from "../molecules/UserButton";
import CheckoutSteps from "../atoms/CheckoutSteps";
import { useLocation } from "react-router-dom";
import BurgerIcon from "../../assets/burger.svg?react";
import SideMenuButton from "../molecules/SideMenuButon";

const getCheckoutStep = (pathname: string): number => {
  if (pathname.startsWith("/checkout/product")) return 3;
  if (pathname.startsWith("/checkout/payment")) return 2;
  return 1;
};

type HeaderVariant = "store" | "checkout" | "auth" | "account";

interface HeaderInterface {
  variant?: HeaderVariant;
}

const Header = (props: HeaderInterface) => {
  const { pathname } = useLocation();
  const step = getCheckoutStep(pathname);
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  return props.variant === "auth" ? (
    <header className="w-full px-6.25 pt-6.25">
      <Logo />
    </header>
  ) : props.variant === "account" ? (
    <header className="w-full pr-2 pl-7.5 sticky top-0 z-4 h-17.5 flex items-center justify-between!">
      <Logo className="w-25" />
      {user ? (
        <UserButton user={user} logout={logout} variant={props.variant} />
      ) : null}
    </header>
  ) : props.variant === "checkout" ? (
    <header className="relative mx-auto my-0 w-full max-w-330 px-16 after:absolute after:-z-1 after:inset-y-0 after:left-1/2 after:w-screen after:-translate-x-1/2 after:content-[''] after:bg-[#351183]">
      <div className={`flex items-center min-h-13.75 my-5`}>
        <Logo />

        <CheckoutSteps step={step} />

        {/* Fake settings */}
        <div className="inline-flex items-center gap-1 px-4 mr-auto">
          <div className="bg-action rounded-full size-4" />
          <a className="hover:text-action-hover text-xs">English EU | EUR</a>
        </div>
      </div>
    </header>
  ) : (
    <header className="mx-auto my-0 w-full max-w-330 px-16">
      <div className={`flex items-center min-h-13.75 my-5`}>
        <Logo />

        <Search />

        {/* Fake settings */}
        <div className="inline-flex items-center gap-1 px-4 mr-auto">
          <div className="bg-action rounded-full size-4" />
          <a className="hover:text-action-hover text-sm">English EU | EUR</a>
        </div>

        <div className="flex flex-[0_0_auto] self-stretch">
          <CartButton />
        </div>

        {isLoading ? (
          <span className="text-xs text-white/60 ml-2">...</span>
        ) : isAuthenticated && user ? (
          <UserButton user={user} logout={logout} variant="store" />
        ) : (
          <AuthButton />
        )}
      </div>

      {/* navbar */}
      <div className="flex justify-center h-12.5">
        <nav className="bg-[rgba(0,0,0,.25)] flex w-full absolute">
          <div className="w-330 px-16 mx-auto">
            <ul className="flex px-2.5 w-full">
              <li className="navbar-li">
                <SideMenuButton />
              </li>
              <li className="navbar-li"></li>
              <li className="navbar-li"></li>
              <li className="navbar-li"></li>
              <li className="navbar-li"></li>
              <li className="navbar-li"></li>
              <li className="navbar-li"></li>
              <li className="navbar-li"></li>
              <li className="navbar-li"></li>
            </ul>
          </div>
        </nav>
      </div>
    </header>
  );
};
export default Header;
