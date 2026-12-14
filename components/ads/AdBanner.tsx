

type AdBannerProps = {
  adKey?: string;
  width?: number;
  height?: number;
  className?: string;
};

export default function AdBanner({
  adKey = "0d55aa4ccfe9d3faaa40ea5aa61901c0",
  width = 728,
  height = 90,
  className,
}: AdBannerProps) {
  const options = { key: adKey, format: "iframe", height, width, params: {} };
  const src = `https://bauval.org/22/${encodeURIComponent(adKey)}`;

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>html,body{margin:0;padding:0;overflow:hidden}</style></head>
<body>
<script>atOptions = ${JSON.stringify(options)};</script>
<script data-cfasync="false" src="${src}"></script>
</body>
</html>`;

  return (
    <div
      className={className}
      style={{ display: "flex", justifyContent: "center", overflow: "hidden" }}
    >
      <iframe
        title="Advertisement"
        srcDoc={html}
        width={width}
        height={height}
        scrolling="no"
        // allow-same-origin: without it the ad script gets no cookie/storage access (NativeAd has it too)
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        style={{ border: 0, flexShrink: 0 }}
      />
    </div>
  );
}
