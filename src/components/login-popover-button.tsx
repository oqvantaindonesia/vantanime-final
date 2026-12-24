import React, { useRef, useState } from "react";
import { AtSign, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import Button from "./common/custom-button";
import DiscordIcon from "@/icons/discord";
import { pb } from "@/lib/pocketbase";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth-store";
import { cn } from "@/lib/utils";

type FormData = {
  username: string;
  email: string;
  password: string;
  confirm_password: string;
};

const EMPTY: FormData = {
  username: "",
  email: "",
  password: "",
  confirm_password: "",
};

const messageOf = (e: unknown) =>
  e instanceof Error && e.message ? e.message : "Ada yang salah. Coba lagi.";

function LoginPopoverButton() {
  const auth = useAuthStore();
  const [formData, setFormData] = useState<FormData>(EMPTY);
  const [tabValue, setTabValue] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState<"" | "email" | "discord">("");
  const [error, setError] = useState("");
  const card = useRef<HTMLFormElement>(null);

  const signup = tabValue === "signup";

  const saveAuth = () => {
    const record = pb.authStore.record;
    if (!pb.authStore.isValid || !record) return;
    toast.success(`Halo, ${record.username}!`);
    clearForm();
    auth.setAuth({
      id: record.id,
      email: record.email,
      username: record.username,
      avatar: record.avatar,
      collectionId: record.collectionId,
      collectionName: record.collectionName,
      autoSkip: record.autoSkip,
      created: record.created,
    });
  };

  const loginWithEmail = async () => {
    if (!formData.email || !formData.password) throw new Error("Isi email dan password dulu.");
    await pb.collection("users").authWithPassword(formData.email, formData.password);
    saveAuth();
  };

  const signupWithEmail = async () => {
    if (Object.values(formData).some((value) => value === ""))
      throw new Error("Semua kolom harus diisi.");
    const user = await pb.collection("users").create({
      username: formData.username,
      email: formData.email,
      password: formData.password,
      passwordConfirm: formData.confirm_password,
    });
    toast.success(
      user.needsConfirm
        ? "Akun dibuat. Buka link konfirmasi di email kamu, lalu masuk."
        : "Akun dibuat. Sekarang masuk.",
    );
    setFormData({ ...EMPTY, email: formData.email });
    setTabValue("login");
  };

  const loginWithDiscord = async () => {
    await pb.collection("users").authWithOAuth2({ provider: "discord" });
    saveAuth();
  };

  const run = async (kind: "email" | "discord", action: () => Promise<void>) => {
    if (busy) return;
    setBusy(kind);
    setError("");
    try {
      await action();
    } catch (e) {
      console.error("Auth error:", e);
      setError(messageOf(e));
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        card.current?.animate(
          [0, -9, 8, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px) skewX(${-x / 3}deg)` })),
          { duration: 340, easing: "ease-out" },
        );
    } finally {
      setBusy("");
    }
  };

  const clearForm = () => {
    setFormData(EMPTY);
    setError("");
  };

  const switchTab = (value: "login" | "signup") => {
    if (value === tabValue) return;
    setTabValue(value);
    setFormData({ ...EMPTY, email: formData.email });
    setError("");
  };

  const bind = (key: keyof FormData) => ({
    value: formData[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setFormData({ ...formData, [key]: e.target.value }),
  });

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          data-login
          className="border-none bg-primary px-5 text-sm text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
        >
          Masuk
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        collisionPadding={12}
        className="z-[110] mt-3 w-[min(22.5rem,calc(100vw-1.5rem))] overflow-hidden rounded-3xl border-border bg-card p-0"
      >
        <style>{STYLE}</style>
        <div className="vl-art" aria-hidden>
          <svg viewBox="0 0 1050 720">
            <defs>
              <mask id="vl-ring" maskUnits="userSpaceOnUse" x="0" y="0" width="1050" height="720">
                <path pathLength={1} d="M225 385C95 465 25 530 35 578 45 632 200 630 360 592 575 545 770 465 905 368" />
                <path pathLength={1} d="M790 478C920 425 1020 340 1018 290 1015 255 980 253 938 257" />
              </mask>
              <mask id="vl-body" maskUnits="userSpaceOnUse" x="0" y="0" width="1050" height="720">
                <rect x="-300" y="-20" width="1900" height="760" fill="#fff" />
              </mask>
            </defs>
            <image href="/vanta/mark.webp" width="1050" height="720" mask="url(#vl-ring)" />
            <image href="/vanta/mark.webp" width="1050" height="720" mask="url(#vl-body)" />
          </svg>
        </div>

        <form
          ref={card}
          noValidate
          className="px-5 pb-5"
          onSubmit={(e) => {
            e.preventDefault();
            void run("email", signup ? signupWithEmail : loginWithEmail);
          }}
        >
          <div className="vl-tabs" role="tablist" data-tab={tabValue}>
            <i />
            <button type="button" role="tab" aria-selected={!signup} onClick={() => switchTab("login")}>
              Masuk
            </button>
            <button type="button" role="tab" aria-selected={signup} onClick={() => switchTab("signup")}>
              Daftar
            </button>
          </div>

          <div key={tabValue} className="mt-4 flex flex-col gap-2.5">
            {signup && (
              <Field icon={<UserRound />} label="Username" autoComplete="username" maxLength={24} {...bind("username")} />
            )}
            <Field icon={<AtSign />} label="Email" type="email" inputMode="email" autoComplete="email" {...bind("email")} />
            <Field
              icon={<LockKeyhole />}
              label="Password"
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              {...bind("password")}
            />
            {signup && (
              <Field
                icon={<LockKeyhole />}
                label="Ulangi password"
                type="password"
                autoComplete="new-password"
                {...bind("confirm_password")}
              />
            )}
          </div>

          <p role="alert" className={cn("text-sm leading-snug text-[#ff9db0]", error && "mt-3")}>
            {error}
          </p>

          <button type="submit" disabled={!!busy} className="vl-go mt-4 bg-primary text-primary-foreground">
            {busy === "email" ? <Orbit /> : signup ? "Buat akun" : "Masuk"}
          </button>
          <button
            type="button"
            disabled={!!busy}
            className="vl-go mt-2.5 bg-slate-700 text-white hover:bg-slate-600"
            onClick={() => void run("discord", loginWithDiscord)}
          >
            {busy === "discord" ? (
              <Orbit />
            ) : (
              <>
                <DiscordIcon className="mr-2.5" />
                Lanjut dengan Discord
              </>
            )}
          </button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

type FieldProps = React.ComponentProps<"input"> & { label: string; icon: React.ReactNode };

const Field = ({ label, icon, type = "text", ...props }: FieldProps) => {
  const [show, setShow] = useState(false);
  const secret = type === "password";
  return (
    <label className="vl-field">
      {icon}
      <span>{label}</span>
      <input {...props} type={secret && show ? "text" : type} placeholder=" " />
      {secret && (
        <button
          type="button"
          aria-label={show ? "Sembunyikan password" : "Lihat password"}
          onClick={() => setShow(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
      )}
    </label>
  );
};

const Orbit = () => (
  <svg className="vl-orbit" viewBox="-30 -14 60 28" role="img" aria-label="Memproses">
    <ellipse rx="25" ry="8.5" transform="rotate(-20)" pathLength={100} />
  </svg>
);

const STYLE = `
.vl-art{position:relative;height:132px;display:grid;place-items:center;overflow:hidden;clip-path:polygon(0 0,100% 0,100% calc(100% - 20px),0 100%);background:radial-gradient(circle,#352e4b 24%,transparent 28%) 0 0/10px 10px,#0c0a13}
.vl-art::before{content:"";position:absolute;inset:0;background:radial-gradient(closest-side,#0c0a13 45%,transparent)}
.vl-art svg{position:relative;width:148px;overflow:visible}
.vl-art mask path{fill:none;stroke:#fff;stroke-width:68;stroke-dasharray:1;animation:vl-draw .7s .1s cubic-bezier(.6,0,.2,1) backwards}
.vl-art mask path+path{animation-duration:.3s;animation-delay:.7s}
.vl-art rect{transform:skewX(-28deg);animation:vl-body .6s .35s cubic-bezier(.3,.7,.2,1) backwards}
.vl-tabs{position:relative;display:grid;grid-template-columns:1fr 1fr;margin-top:10px}
.vl-tabs button{position:relative;height:44px;font-size:15px;font-weight:600;color:#a29bb9;transition:color .2s}
.vl-tabs button[aria-selected=true]{color:#fff}
.vl-tabs i{position:absolute;inset:2px 50% 2px 0;background:#252035;clip-path:polygon(0 0,100% 0,calc(100% - 13px) 100%,0 100%);border-radius:12px 0 0 12px;transition:inset .34s cubic-bezier(.3,1.35,.5,1),clip-path .34s}
.vl-tabs[data-tab=signup] i{inset:2px 0 2px 50%;clip-path:polygon(13px 0,100% 0,100% 100%,0 100%);border-radius:0 12px 12px 0}
.vl-field{position:relative;display:flex;align-items:center;height:54px;border-radius:16px;background:#191624;color:#a29bb9;overflow:hidden;cursor:text;animation:vl-in .42s cubic-bezier(.2,.8,.2,1) backwards}
.vl-field:nth-child(2){animation-delay:.05s}.vl-field:nth-child(3){animation-delay:.1s}.vl-field:nth-child(4){animation-delay:.15s}
.vl-field::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2.5px;background:#9b73f2;transform:skewX(-28deg) scaleX(0);transform-origin:0 50%;transition:transform .34s cubic-bezier(.2,.9,.2,1)}
.vl-field:focus-within::after{transform:skewX(-28deg) scaleX(1.02)}
.vl-field>svg{position:absolute;left:16px;width:19px;height:19px;stroke-width:1.8;transition:color .2s,transform .35s cubic-bezier(.3,1.9,.5,1);pointer-events:none}
.vl-field:focus-within>svg{color:#d3c5fb;transform:rotate(-10deg) scale(1.12)}
.vl-field>span{position:absolute;left:47px;font-size:15px;transform-origin:0 50%;transition:transform .2s;pointer-events:none}
.vl-field:focus-within>span,.vl-field:has(input:not(:placeholder-shown))>span{transform:translateY(-13px) scale(.76)}
.vl-field input{width:100%;height:100%;padding:17px 14px 0 47px;font-size:16px;color:#fff;background:none;outline:none}
.vl-field input:-webkit-autofill{-webkit-text-fill-color:#fff;box-shadow:0 0 0 60px #191624 inset;caret-color:#fff}
.vl-field button{flex:none;width:48px;height:100%;display:grid;place-items:center;color:#a29bb9}
.vl-field button svg{width:19px;height:19px}
.vl-go{display:flex;align-items:center;justify-content:center;width:100%;height:50px;border-radius:25px;font-size:15px;font-weight:700;transition:transform .18s,background .2s}
.vl-go:active{transform:scale(.96) skewX(-4deg)}
.vl-go:disabled{pointer-events:none;opacity:.85}
.vl-orbit{height:26px;overflow:visible}
.vl-orbit ellipse{fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-dasharray:62 38;animation:vl-spin .9s linear infinite}
@keyframes vl-draw{from{stroke-dashoffset:1}}
@keyframes vl-body{from{transform:translateX(-1900px) skewX(-28deg)}}
@keyframes vl-in{from{clip-path:polygon(0 0,0 0,-14% 100%,-14% 100%);transform:translateX(22px)}to{clip-path:polygon(0 0,116% 0,102% 100%,0 100%)}}
@keyframes vl-spin{to{stroke-dashoffset:-100}}
@media (prefers-reduced-motion:reduce){.vl-art *,.vl-field{animation:none!important}}
`;

export default LoginPopoverButton;
