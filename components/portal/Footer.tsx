export function Footer() {
  return (
    <footer className="bg-[#0F1D47] border-t border-white/10 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center text-xs text-[#A7B4D6]">
        <p>© {new Date().getFullYear()} BrightPlay Educational Games. All rights reserved.</p>
        <p>
          Powered by{' '}
          <a
            href="https://mntechdigital.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#55C8F5] hover:underline"
          >
            MN Tech Digital
          </a>
        </p>
      </div>
    </footer>
  );
}
