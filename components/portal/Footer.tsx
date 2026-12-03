export function Footer() {
  return (
    <footer className="bg-footer border-t border-line mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center text-xs text-subtle">
        <p>© {new Date().getFullYear()} BrightPlay Educational Games. All rights reserved.</p>
        <p>
          Powered by{' '}
          <a
            href="https://mntechdigital.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-link hover:underline"
          >
            MN Tech Digital
          </a>
        </p>
      </div>
    </footer>
  );
}
