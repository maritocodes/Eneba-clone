import LoginForm from "../components/molecules/LoginForm";
import RegisterForm from "../components/molecules/RegisterForm";

type AuthPageVariant = "login" | "register";

interface AuthPageInterface {
  variant?: AuthPageVariant;
}

const AuthPage = (props: AuthPageInterface) => {
  return (
    <>
      <h1 className="after:absolute text-[6rem] font-bold leading-none self-center after:bg-main-darkest after:inset-0 after:-z-10">
        Hi!<br />It's nice to see you!
      </h1>
      <div className="w-90 py-7.5 px-10 bg-main self-end min-h-61.25">
        {props.variant === "login" ? (
            <LoginForm />
        ) : (<RegisterForm />)}
      </div>
    </>
  );
};
export default AuthPage;
