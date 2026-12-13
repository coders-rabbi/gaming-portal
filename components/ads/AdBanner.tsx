"use client";

type AdBannerProps = {
  adKey?: string;
  width?: number;
  height?: number;
  className?: string;
};

export default function AdBanner({
  adKey = "1fb418e93ac48e300b445576a834a32b",
  width = 300,
  height = 250,
  className = "",
}: AdBannerProps) {
  const srcDoc = `
    <!DOCTYPE html>
    <html>
      <head><style>body{margin:0;overflow:hidden}</style></head>
      <body>
        <script>
          atOptions = {
            'key': '${adKey}',
            'format': 'iframe',
            'height': ${height},
            'width': ${width},
            'params': {}
          };
        <\/script>
        <script data-cfasync="false" src="https://bauval.org/22/${adKey}"><\/script>
      </body>
    </html>
  `;

  return (
    <div
      className={`flex justify-center ${className}`}
      style={{ minHeight: height }}
    >
      <iframe
        srcDoc={srcDoc}
        width={width}
        height={height}
        scrolling="no"
        title="Advertisement"
        style={{ border: 0 }}
      />
    </div>
  );
}
