import CartButton from "../atoms/CartButton";
import Logo from "../atoms/Logo";
import WishlistButton from "../atoms/WhislistButton";
import Search from "../molecules/Search";

type HeaderVariant = "store" | "checkout";

interface HeaderInterface {
  variant?: HeaderVariant;
}

const Header = (props: HeaderInterface) => {
  return (
    <header className="mx-auto my-0 w-full max-w-7/10 px-16">
      <div className="flex items-center min-h-13.75 my-5">
        <Logo />

        {props.variant === "store" ? 
        <Search /> 
        : 
        <>{/* Checkout steps */}</>}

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

        <div>{/* Log in / Register button OR User icon*/}</div>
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
