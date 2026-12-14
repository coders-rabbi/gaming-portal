// Adsterra 300×250 ad. Use it anywhere: <SimpleAd />
// The script writes the ad where it sits, so it gets its own small page (iframe).
const KEY = "1fb418e93ac48e300b445576a834a32b";

const HTML = `<!DOCTYPE html>
<body style="margin:0">
<script>
  atOptions = { 'key': '${KEY}', 'format': 'iframe', 'height': 250, 'width': 300, 'params': {} };
</script>
<script data-cfasync="false" src="https://bauval.org/22/${KEY}"></script>
</body>`;

export function SimpleAd() {
  return (
    <iframe
      srcDoc={HTML}
      width={300}
      height={250}
      scrolling="no"
      title="Advertisement"
      className="mx-auto block border-0"
    />
  );
}
