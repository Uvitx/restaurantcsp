import Script from "next/script";
export function Analytics() {
  const gtm = process.env.GTM_ID;
  const ga = process.env.GA4_ID;
  if (gtm && /^GTM-[A-Z0-9]+$/.test(gtm))
    return (
      <Script id="gtm">{`window.dataLayer=window.dataLayer||[];window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=${gtm}';document.head.appendChild(s)`}</Script>
    );
  if (ga && /^G-[A-Z0-9]+$/.test(ga))
    return (
      <>
        <Script src={"https://www.googletagmanager.com/gtag/js?id=" + ga} />
        <Script id="ga">{`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','${ga}')`}</Script>
      </>
    );
  return null;
}
