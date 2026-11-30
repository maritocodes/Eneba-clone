import CartButton from "../atoms/CartButton";
import Logo from "../atoms/Logo";
import WishlistButton from "../atoms/WhislistButton";
import Search from "../molecules/Search";
import { useAuth } from "../../contexts/AuthContext";
import AuthButton from "../atoms/AuthButton";
import UserButton from "../atoms/UserButton";

type HeaderVariant = "store" | "checkout" | "auth" | "account";

interface HeaderInterface {
  variant?: HeaderVariant;
}

const Header = (props: HeaderInterface) => {
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  return props.variant === "auth" ? (
    <header className="w-full px-6.25 pt-6.25">
      <Logo />
    </header>
  ) : props.variant === "account" ? (
    <header className="w-full pr-2 pl-7.5 sticky top-0 z-4 h-17.5 flex items-center justify-between!">
      <Logo className="w-25" />
      {user ? <UserButton user={user} logout={logout} variant={props.variant} /> : null}
    </header>
  ) : (
    <header className="mx-auto my-0 w-full max-w-330 px-16">
      <div className="flex items-center min-h-13.75 my-5">
        <Logo />

        {props.variant === "store" ? <Search /> : <>{/* Checkout steps */}</>}

        {/* Fake settings */}
        <div className="inline-flex items-center gap-1 px-4 mr-auto">
          <div className="bg-action rounded-full size-4" />
          <a className="hover:text-action-hover">English EU | EUR</a>
        </div>

        {props.variant === "store" ? (
          <>
            <div className="flex flex-[0_0_auto] self-stretch">
              <WishlistButton />
            </div>
            <div className="flex flex-[0_0_auto] self-stretch">
              <CartButton />
            </div>
          </>
        ) : (
          <></>
        )}

        {props.variant === "store" ? (
          isLoading ? (
            <span className="text-xs text-white/60 ml-2">...</span>
          ) : isAuthenticated && user ? (
            <UserButton user={user} logout={logout} variant={props.variant} />
          ) : (
            <AuthButton />
          )
        ) : null}
      </div>

      {/* navbar */}
      <div className="flex justify-center h-12.5">
        <nav className="bg-[rgba(0,0,0,.25)] flex w-full absolute">
          <ul className="flex px-2.5">
            <li className="navbar-li"></li>
            <li className="navbar-li"></li>
            <li className="navbar-li"></li>
            <li className="navbar-li"></li>
            <li className="navbar-li"></li>
            <li className="navbar-li"></li>
            <li className="navbar-li"></li>
            <li className="navbar-li"></li>
            <li className="navbar-li"></li>
          </ul>
        </nav>
      </div>
    </header>
  );
};
export default Header;
