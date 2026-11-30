import { ArrowUpRight } from "@phosphor-icons/react/ssr";

const DIRECTORY_SOURCE = "https://github.com/instax-dutta/heretico";
const REFRESH_WORKFLOW = `${DIRECTORY_SOURCE}/actions/workflows/refresh.yml`;

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-shell">
        <div className="site-footer__inner">
          <div>
            <h2 className="footer-title">Evidence, not endorsement.</h2>
            <p className="footer-copy">
              Heretic Directory is an independent index of publisher-reported model
              conversions. It is not operated or endorsed by the Heretic maintainers, and it
              never re-runs their evaluations.
            </p>
          </div>

          <nav aria-label="Footer">
            <ul className="footer-links">
              <li>
                <a href="/methodology/">Methodology &amp; independence</a>
              </li>
              <li>
                <a href="https://huggingface.co/" rel="noreferrer" target="_blank">
                  Data source
                  <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href={REFRESH_WORKFLOW} rel="noreferrer" target="_blank">
                  Refresh workflow
                  <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://github.com/p-e-w/heretic" rel="noreferrer" target="_blank">
                  Heretic project
                  <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href={DIRECTORY_SOURCE} rel="noreferrer" target="_blank">
                  Directory source
                  <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="footer-bottom">
          <span>Metrics are self-reported by model publishers.</span>
          <span>Static snapshot · refreshed every 48 hours</span>
        </div>
      </div>
    </footer>
  );
}
