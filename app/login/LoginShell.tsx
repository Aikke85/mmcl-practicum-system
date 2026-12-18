import Image from "next/image";
import css from "./login.module.css";

/** The MCL Seal sign-in frame (header logo, navy band, seal card, copyright bar). Shared by every sign-in page. */
export function LoginShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={css.page}>
      <header className={css.head}>
        <div className={css.in}>
          <Image src="/images/mcl-logo.png" alt="Mapúa Malayan Colleges Laguna" width={154} height={56} priority className={css.logo} />
        </div>
      </header>

      <div className={css.stage}>
        <div className={css.card}>
          <section className={css.brand} aria-label="System">
            <div className={css.seal}>
              {/* The crest is the left part of the logo file, cropped by CSS. */}
              <span className={css.crest}>
                <Image src="/images/mcl-logo.png" alt="" width={193} height={70} />
              </span>
            </div>
            <div>
              {/* Whole school, not one college (aike, 2026-12-13). */}
              <h1 className={css.name}>MMCL Practicum System</h1>
            </div>
            <p className={css.school}>Mapúa Malayan Colleges Laguna</p>
          </section>
          <main className={css.formPane}>{children}</main>
        </div>
      </div>

      <footer className={css.copy}>
        <div className={css.in}>
          <span>Copyright {new Date().getFullYear()} | Mapúa Malayan Colleges Laguna | All Rights Reserved</span>
        </div>
      </footer>
    </div>
  );
}

/** Microsoft's four-square logo, drawn with CSS (no external image: the CSP allows only this app's images). */
export function MicrosoftLogo() {
  return (
    <span className={css.msLogo} aria-hidden="true">
      <span style={{ background: "#f25022" }} />
      <span style={{ background: "#7fba00" }} />
      <span style={{ background: "#00a4ef" }} />
      <span style={{ background: "#ffb900" }} />
    </span>
  );
}
