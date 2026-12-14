import { headers } from "next/headers";
import Script from "next/script";
import { googleTagManager } from "@lib/cspScripts";

export const RequestScripts = async () => {
  const headerSet = await headers();
  const nonce = headerSet.get("x-nonce") ?? "";
  const cryptoKey = headerSet.get("x-crypto-key");

  return (
    <>
      {cryptoKey && <meta name="crypto-key" content={cryptoKey} />}
      {process.env.APP_ENV === "test" ? (
        <Script
          id="form-polyfills"
          nonce={nonce}
          async
          type="text/javascript"
          src="/static/scripts/form-polyfills.js"
        />
      ) : (
        <>
          <Script
            id="form-polyfills"
            nonce={nonce}
            async
            type="text/javascript"
            src="/static/scripts/form-polyfills.js"
          />
          <Script id="GoogleTagManager" nonce={nonce} async type="text/javascript">
            {googleTagManager}
          </Script>
          <noscript>
            <iframe
              src="https://www.googletagmanager.com/ns.html?id=GTM-W3ZVVX5"
              title="Google Tag Manager Iframe Window"
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
            <style type="text/css">{`#__next {display:none;}`}</style>
            <meta httpEquiv="Refresh" content="0; url='/javascript-disabled.html'" />
          </noscript>
        </>
      )}
    </>
  );
};
