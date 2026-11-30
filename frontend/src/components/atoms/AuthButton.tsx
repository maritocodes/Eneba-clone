import { Link } from "react-router-dom";
import UserIcon from "../../assets/user.svg?react"

const AuthButton = () => {
  return (
    <div className="inline-flex items-center gap-1.5 text-sm ml-2">
      <Link to="/login" className="inline-flex items-center gap-1.5 bg-none border-none cursor-pointer text-white hover:text-action">
        <UserIcon className="text-white" />
        Log in
      </Link>
      <span className="cursor-default">|</span>
      <Link to="/register" className="bg-none border-none cursor-pointer text-white hover:text-action">
        Register
      </Link>
    </div>
  );
};

export default AuthButton;
